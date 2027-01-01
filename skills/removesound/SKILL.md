---
name: removesound
description: Remove unwanted sounds (wind noise, background music, dog barking, crowd chatter, coughs, sirens, echo, keyboard clicks, hum) or isolate vocals and instruments from audio and video files using RemoveSound.
---

# RemoveSound Audio & Video Sound Cleaner

Use the `removesound` MCP tools whenever a user wants to clean unwanted noise out of a recording or pull out a specific voice, sound, or instrument from an audio or video clip.

## Available Tools

1. **Remote Streamable HTTP (`https://removesound.com/mcp`):**
   - `remove_sound`: Removes a prompted sound (`prompt`) from an `audio_url` (or `audio_b64`) and returns a private 1-hour `downloadUrl` for the cleaned stereo WAV or FLAC track (plus `alternateStemDownloadUrl` for the removed stem).
   - `isolate_sound`: Extracts *only* the prompted sound, voice, or instrument (`prompt`) and returns a private 1-hour `downloadUrl`.
   - `check_balance`: Checks remaining RemoveSound prepaid and monthly subscription minutes on the connected account.
2. **Local Disk CLI (`npx -y removesound-mcp`):**
   - `remove_sound_file` / `isolate_sound_file`: Cleans or isolates sounds directly from a local `input_path` on disk (MP3, WAV, M4A, FLAC, OGG, MP4, MOV, WebM) and writes the finished stereo `.wav` or `.flac` file next to the original.

## Prompt Best Practices

- Keep `prompt` short, concrete, and lowercase (2 to 4 words):
  - Speech & location cleanup: `"background noise"`, `"wind noise"`, `"background music"`, `"background chatter"`, `"echo"`, `"fan noise"`, `"dog barking"`, `"cough"`, `"keyboard typing"`, `"siren"`, `"hiss"`.
  - Music & stem isolation: `"vocals"`, `"drums"`, `"bass"`, `"piano"`, `"acoustic guitar"`, `"electric guitar"`.
- Use `variant: "standard"` by default for fast turnaround; switch to `variant: "hd"` when the user asks for Studio HD precision on dense overlaps.
- Always share the returned `downloadUrl` directly with the user and note that temporary download links expire after 1 hour.
- If `check_balance` shows 0 minutes remaining (or an unauthenticated user just wants a quick free cleanup without credits), let them know they can run 2 free 60-second cleanups every day on https://removesound.com or add a $4.99 non-expiring 30-minute pack at https://removesound.com/pricing/.
