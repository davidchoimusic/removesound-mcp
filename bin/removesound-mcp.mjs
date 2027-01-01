#!/usr/bin/env node
/**
 * removesound-mcp: Zero-dependency stdio Model Context Protocol (MCP) server for RemoveSound.
 * Removes or isolates any plain-English described sound from local audio/video files or HTTPS URLs
 * via https://removesound.com/api/v1/separate using REMOVESOUND_API_KEY.
 */
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'

const VERSION = '1.1.0'
const API_ORIGIN = (process.env.REMOVESOUND_API_ORIGIN || 'https://removesound.com').replace(/\/+$/, '')
const SUPPORTED_PROTOCOLS = new Set(['2024-11-05', '2025-03-26', '2025-06-18'])

const cliArgs = process.argv.slice(2)
if (cliArgs.includes('--version') || cliArgs.includes('-v')) {
  process.stdout.write(`${VERSION}\n`)
  process.exit(0)
}
if (cliArgs.includes('--help') || cliArgs.includes('-h')) {
  process.stdout.write(
    [
      `removesound-mcp v${VERSION}`,
      'Official Model Context Protocol (MCP) stdio server for RemoveSound (https://removesound.com).',
      '',
      'Usage (stdio MCP server):',
      '  REMOVESOUND_API_KEY=rs_live_... npx -y removesound-mcp',
      '',
      'Remote Streamable HTTP alternative (no local install):',
      '  https://removesound.com/mcp (Header: Authorization: Bearer rs_live_...)',
      '',
      'Create an API key and top up minute packs at https://removesound.com/developers/',
      '',
    ].join('\n'),
  )
  process.exit(0)
}

const TOOLS = [
  {
    name: 'remove_sound_file',
    title: 'Remove Sound from Audio or Video File',
    description:
      'Remove a specific unwanted sound (for example "dog barking", "wind noise", "cough", "keyboard typing", "siren", "echo", or "background music") from a local audio or video file (or HTTPS audio_url) and write the cleaned stereo WAV or FLAC file to disk.',
    inputSchema: {
      type: 'object',
      properties: {
        input_path: {
          type: 'string',
          description: 'Path to a local audio or video file on disk (MP3, WAV, M4A, FLAC, OGG, MP4, MOV, WebM up to 2 min WAV / 4 min FLAC / 25 MB). Optional if audio_url is provided.',
        },
        audio_url: {
          type: 'string',
          description: 'Optional HTTPS URL to an audio or video file when cleaning a remote file instead of input_path.',
        },
        prompt: {
          type: 'string',
          description: 'Short plain-English description of the sound to remove, e.g. "dog barking", "wind noise", or "background music".',
        },
        output_path: {
          type: 'string',
          description: 'Optional output file path on disk. Defaults to <input_name>-removed.wav next to input_path (auto-numbered if a file already exists).',
        },
        overwrite: {
          type: 'boolean',
          description: 'Set true to allow overwriting an existing output_path (never overwrites input_path). Defaults to false.',
        },
        variant: {
          type: 'string',
          enum: ['standard', 'hd', 'base', 'large'],
          description: 'Separation quality tier: "standard" for fast turnaround or "hd" for Studio HD precision. Defaults to "standard".',
        },
        output_format: {
          type: 'string',
          enum: ['wav', 'flac'],
          description: 'Output audio format ("wav" 16-bit PCM or lossless "flac"). Defaults to "wav".',
        },
      },
      required: ['prompt'],
    },
    annotations: {
      title: 'Remove Sound from Audio or Video File',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
  },
  {
    name: 'isolate_sound_file',
    title: 'Isolate Sound or Instrument from Audio or Video File',
    description:
      'Isolate ONLY a target sound, voice, or instrument (for example "acoustic guitar", "piano", "drums", "bass", "saxophone", or "vocals") from a local audio or video file (or HTTPS audio_url) and write the isolated stereo WAV or FLAC file to disk.',
    inputSchema: {
      type: 'object',
      properties: {
        input_path: {
          type: 'string',
          description: 'Path to a local audio or video file on disk (MP3, WAV, M4A, FLAC, OGG, MP4, MOV, WebM up to 2 min WAV / 4 min FLAC / 25 MB). Optional if audio_url is provided.',
        },
        audio_url: {
          type: 'string',
          description: 'Optional HTTPS URL to an audio or video file when isolating from a remote file instead of input_path.',
        },
        prompt: {
          type: 'string',
          description: 'Short plain-English description of the sound or instrument to isolate, e.g. "acoustic guitar", "piano", or "vocals".',
        },
        output_path: {
          type: 'string',
          description: 'Optional output file path on disk. Defaults to <input_name>-isolated.wav next to input_path (auto-numbered if a file already exists).',
        },
        overwrite: {
          type: 'boolean',
          description: 'Set true to allow overwriting an existing output_path (never overwrites input_path). Defaults to false.',
        },
        variant: {
          type: 'string',
          enum: ['standard', 'hd', 'base', 'large'],
          description: 'Separation quality tier: "standard" for fast turnaround or "hd" for Studio HD precision. Defaults to "standard".',
        },
        output_format: {
          type: 'string',
          enum: ['wav', 'flac'],
          description: 'Output audio format ("wav" 16-bit PCM or lossless "flac"). Defaults to "wav".',
        },
      },
      required: ['prompt'],
    },
    annotations: {
      title: 'Isolate Sound or Instrument from Audio or Video File',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
  },
  {
    name: 'check_balance',
    title: 'Check RemoveSound Minute Balance',
    description: 'Check remaining RemoveSound API and MCP minute credits on the authenticated account.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
    annotations: {
      title: 'Check RemoveSound Minute Balance',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
]

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`)
}

function sendToolError(id, message) {
  send({
    jsonrpc: '2.0',
    id,
    result: {
      isError: true,
      content: [{ type: 'text', text: message }],
    },
  })
}

async function handleCall(id, params) {
  const apiKey = (process.env.REMOVESOUND_API_KEY || '').trim()
  if (!apiKey) {
    return sendToolError(
      id,
      'Missing REMOVESOUND_API_KEY. Set REMOVESOUND_API_KEY=rs_live_... in your MCP configuration. Create a key at https://removesound.com/developers/',
    )
  }

  const name = params?.name
  const args = params?.arguments || {}

  if (name === 'check_balance') {
    const r = await fetch(`${API_ORIGIN}/api/v1/balance`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'User-Agent': `removesound-mcp/${VERSION}`,
      },
    })
    const j = await r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }))
    return send({
      jsonrpc: '2.0',
      id,
      result: { isError: !r.ok || j.ok === false, content: [{ type: 'text', text: JSON.stringify(j, null, 2) }] },
    })
  }

  if (name === 'remove_sound_file' || name === 'isolate_sound_file') {
    const prompt = String(args.prompt || '').trim()
    if (!prompt) {
      return sendToolError(id, 'Provide a plain-English "prompt" describing the sound to remove or isolate (e.g. "dog barking" or "wind noise").')
    }

    const rawInputPath = typeof args.input_path === 'string' ? args.input_path.trim() : ''
    const rawAudioUrl = typeof args.audio_url === 'string' ? args.audio_url.trim() : ''
    if (!rawInputPath && !rawAudioUrl) {
      return sendToolError(id, 'Provide either "input_path" (path to a local audio/video file) or "audio_url" (HTTPS URL).')
    }

    const outputFormat = args.output_format === 'flac' ? 'flac' : 'wav'
    const variant = args.variant === 'large' || args.variant === 'hd' ? 'hd' : 'standard'
    const bodyPayload = {
      prompt,
      variant,
      output_format: outputFormat,
    }

    let resolvedInPath = ''
    if (rawInputPath) {
      resolvedInPath = resolve(rawInputPath)
      if (!existsSync(resolvedInPath)) {
        return sendToolError(id, `Input file not found: ${resolvedInPath}`)
      }
      const st = statSync(resolvedInPath)
      if (!st.isFile()) {
        return sendToolError(id, `Input path is not a regular file: ${resolvedInPath}`)
      }
      if (st.size > 25 * 1024 * 1024) {
        return sendToolError(id, `Input file exceeds 25 MB synchronous API limit (${(st.size / (1024 * 1024)).toFixed(1)} MB).`)
      }
      bodyPayload.audio_b64 = readFileSync(resolvedInPath).toString('base64')
    } else {
      bodyPayload.audio_url = rawAudioUrl
    }

    const r = await fetch(`${API_ORIGIN}/api/v1/separate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'User-Agent': `removesound-mcp/${VERSION}`,
      },
      body: JSON.stringify(bodyPayload),
    })
    const j = await r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }))
    if (!r.ok || !j.ok) {
      return sendToolError(id, String(j.error || `RemoveSound API returned HTTP ${r.status}`))
    }

    const modeSuffix = name === 'remove_sound_file' ? 'removed' : 'isolated'
    const extOut = `.${j.audioFormat === 'flac' ? 'flac' : outputFormat}`
    let defaultOutPath
    if (resolvedInPath) {
      const stem = basename(resolvedInPath, extname(resolvedInPath))
      defaultOutPath = join(dirname(resolvedInPath), `${stem}-${modeSuffix}${extOut}`)
    } else {
      let urlStem = 'audio'
      try {
        const u = new URL(rawAudioUrl)
        const base = basename(u.pathname, extname(u.pathname))
        if (base) urlStem = base
      } catch {}
      defaultOutPath = resolve(`${urlStem}-${modeSuffix}${extOut}`)
    }

    const hasExplicitOut = typeof args.output_path === 'string' && args.output_path.trim().length > 0
    let outPath = hasExplicitOut ? resolve(args.output_path.trim()) : defaultOutPath

    if (resolvedInPath && outPath === resolvedInPath) {
      return sendToolError(id, 'Refusing to overwrite source input_path. Choose a different output_path.')
    }
    if (existsSync(outPath) && args.overwrite !== true) {
      if (hasExplicitOut) {
        return sendToolError(
          id,
          `Output file already exists at ${outPath}. Pass overwrite: true or choose a new output_path.`,
        )
      }
      const dir = dirname(outPath)
      const base = basename(outPath, extOut)
      let n = 2
      while (existsSync(join(dir, `${base}-${n}${extOut}`))) n++
      outPath = join(dir, `${base}-${n}${extOut}`)
    }

    const outB64 = name === 'remove_sound_file' ? j.removedWavB64 : j.isolatedWavB64
    writeFileSync(outPath, Buffer.from(outB64, 'base64'))

    return send({
      jsonrpc: '2.0',
      id,
      result: {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ok: true,
                mode: modeSuffix,
                outputPath: outPath,
                audioFormat: j.audioFormat || outputFormat,
                modelId: j.modelId || `removesound-${variant}`,
                promptNormalized: j.promptNormalized,
                durationSeconds: j.durationSeconds,
                sampleRate: j.sampleRate,
                ...(j.truncated ? { truncated: true, warning: j.warning } : {}),
              },
              null,
              2,
            ),
          },
        ],
      },
    })
  }

  send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${name}` } })
}

const rl = createInterface({ input: process.stdin, terminal: false })
rl.on('line', (line) => {
  if (!line.trim()) return
  let msg
  try {
    msg = JSON.parse(line)
  } catch {
    return
  }
  if (msg.method === 'notifications/initialized' || msg.method === 'notifications/cancelled') return

  if (msg.method === 'initialize') {
    const requested = String(msg.params?.protocolVersion || '')
    const negotiated = SUPPORTED_PROTOCOLS.has(requested) ? requested : '2024-11-05'
    return send({
      jsonrpc: '2.0',
      id: msg.id,
      result: {
        protocolVersion: negotiated,
        capabilities: { tools: {} },
        serverInfo: {
          name: 'removesound-mcp',
          title: 'RemoveSound Sound Removal & Isolation MCP Server',
          version: VERSION,
        },
      },
    })
  }

  if (msg.method === 'ping') {
    return send({ jsonrpc: '2.0', id: msg.id, result: {} })
  }

  if (msg.method === 'tools/list') {
    return send({ jsonrpc: '2.0', id: msg.id, result: { tools: TOOLS } })
  }

  if (msg.method === 'resources/list') {
    return send({ jsonrpc: '2.0', id: msg.id, result: { resources: [] } })
  }

  if (msg.method === 'prompts/list') {
    return send({ jsonrpc: '2.0', id: msg.id, result: { prompts: [] } })
  }

  if (msg.method === 'tools/call') {
    void handleCall(msg.id, msg.params).catch((err) => {
      sendToolError(msg.id, err instanceof Error ? err.message : String(err))
    })
    return
  }

  if (msg.id !== undefined) {
    send({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: `Method not found: ${msg.method}` } })
  }
})
