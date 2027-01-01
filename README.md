# removesound-mcp

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-davidchoimusic-removesound-mcp-b857f4ad/badge.svg)](https://www.tensorblock.co/mcp/servers/github-davidchoimusic-removesound-mcp-b857f4ad)

Official Model Context Protocol (MCP) server for [RemoveSound](https://removesound.com): remove or isolate any plain-English described sound (`dog barking`, `wind noise`, `background music`, `cough`, `keyboard typing`, `siren`, `echo`, `vocals`, `drums`, `bass`, `piano`, `acoustic guitar`) from audio and video files.

Zero external npm dependencies. Supports both **local disk files via stdio (`npx -y removesound-mcp`)** and **zero-install Remote Streamable HTTP (`https://removesound.com/mcp`)**.

- **Web Studio (2 free 60s cleanups/day, no sign-up):** https://removesound.com
- **API Keys & Interactive Setup:** https://removesound.com/developers/
- **OpenAPI 3.1 Spec:** https://removesound.com/openapi.json
- **LLM Reference:** https://removesound.com/llms-full.txt

---

## Tools Included

### Local Stdio Package (`npx -y removesound-mcp`)
| Tool | Description |
| --- | --- |
| `remove_sound_file` | Remove an unwanted sound (`prompt`) from a local audio/video file (`input_path`) or HTTPS `audio_url` and save the cleaned stereo `.wav` or `.flac` file to disk. |
| `isolate_sound_file` | Isolate *only* a target sound, voice, or instrument (`prompt`) from a local audio/video file (`input_path`) or HTTPS `audio_url` and save the isolated `.wav` or `.flac` file to disk. |
| `check_balance` | Check remaining RemoveSound prepaid and monthly minute credits. |

### Remote Streamable HTTP (`https://removesound.com/mcp`)
Exposes `remove_sound`, `isolate_sound`, and `check_balance` directly over HTTPS JSON-RPC 2.0 with zero local installation. Supports **1-click OAuth 2.1 + PKCE sign-in** (Claude.ai Connectors, ChatGPT MCP Apps, Cursor, Grok Bot) as well as `Authorization: Bearer rs_live_...` API keys, and returns temporary **1-hour private download links** (`downloadUrl` and `alternateStemDownloadUrl`) so web chat clients stay fast and compact.

---

## Quick Setup

First, create an `rs_live_...` secret key at https://removesound.com/developers/.

### Option 1: Local Disk Files (`npx -y removesound-mcp`)

Best for **Claude Desktop**, **Claude Code**, **Cursor**, **Windsurf**, **VS Code**, **Google Antigravity**, **Gemini CLI**, and **OpenAI Codex** when cleaning MP3, WAV, M4A, FLAC, OGG, MP4, MOV, or WebM files stored on your computer:

```json
{
  "mcpServers": {
    "removesound": {
      "command": "npx",
      "args": ["-y", "removesound-mcp"],
      "env": {
        "REMOVESOUND_API_KEY": "rs_live_YOUR_API_KEY"
      }
    }
  }
}
```

Or add in one terminal command:

```bash
# Claude Code (local file stdio)
claude mcp add removesound -e REMOVESOUND_API_KEY=rs_live_YOUR_API_KEY -- npx -y removesound-mcp
```

### Option 2: Remote Streamable HTTP (No Local Install)

Best when passing public or presigned `https://` audio/video URLs or connecting cloud AI agents:

```bash
# Claude Code (remote HTTP)
claude mcp add --transport http removesound https://removesound.com/mcp --header "Authorization: Bearer rs_live_YOUR_API_KEY"

# Google Antigravity
agy mcp add --header "Authorization: Bearer rs_live_YOUR_API_KEY" removesound https://removesound.com/mcp

# Gemini CLI
gemini mcp add --transport http --scope user --header "Authorization: Bearer rs_live_YOUR_API_KEY" removesound https://removesound.com/mcp

# OpenAI Codex
export REMOVESOUND_API_KEY="rs_live_YOUR_API_KEY"
codex mcp add removesound --url https://removesound.com/mcp --bearer-token-env-var REMOVESOUND_API_KEY
```

Standard HTTP MCP JSON (`Cursor`, `VS Code`, `.mcp.json`):

```json
{
  "mcpServers": {
    "removesound": {
      "type": "http",
      "url": "https://removesound.com/mcp",
      "headers": {
        "Authorization": "Bearer rs_live_YOUR_API_KEY"
      }
    }
  }
}
```

---

## Example Prompts

Once connected, ask your AI assistant in plain English:

- `"Remove wind noise from /Users/alex/Desktop/interview.mp4 and save the cleaned WAV next to it."`
- `"Remove dog barking from /Users/alex/Downloads/podcast-ep12.m4a using hd quality."`
- `"Isolate only the acoustic guitar from /Users/alex/Music/demo.mp3 as a lossless flac file."`
- `"Check my remaining RemoveSound minute balance."`

---

## Supported Formats & Quality Modes

- **Input media:** `MP3`, `WAV`, `M4A`, `FLAC`, `OGG`, `MP4`, `MOV`, `WebM` (up to 5 minutes / 25 MB per synchronous API call, or up to 15 minutes in the Web Studio).
- **Output audio:** Stereo 16-bit PCM `wav` (default) or lossless `flac`.
- **Quality tiers (`variant`):** `"standard"` (fast turnaround) or `"hd"` (Studio HD precision, same minute rate).
- **Billing:** Bills exact clip duration (10-second minimum; 0 seconds billed on failed calls). Non-expiring packs start at $4.99 for 30 minutes at https://removesound.com/pricing/.

## License

MIT
