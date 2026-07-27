# AI Donation Responses

Generates LLM replies to donations and speaks them with the StreamKit+ TTS engine.

- **Addon id:** `ai-response`
- **Type:** `platform.donation`
- **Minimum StreamKit+:** `1.0.49` (needs `tts.getVoiceInfo`, LLM, TTS, dashboard incoming events)

## Features

- Minimum donation amount + currency (defaults to the app currency); any incoming currency is converted
- Pre-made personality profiles (modal chooser with descriptions) plus Custom prompt
- Custom profile unlocks personality textarea + reply length / deviation settings
- Optional streamer info block passed into the system prompt
- If the donation message asks a question, the reply must answer it
- Context: current donation, last 3 donations overall, last 3 from the same donor
- Reply language: app locale (default), donor message language, or a fixed language
- Configurable trigger delay before generation / TTS
- When TTS engine is **ElevenLabs**, the system prompt adds markup guidance (`<break />`, `[laughs]` / emotion audio tags, spoken number normalization)

## Settings tips

- Prefer writing the personality prompt in **English** to save tokens
- Prefer **ElevenLabs** in StreamKit+ TTS settings for higher-quality speech

## Permissions

| Permission | Why |
| --- | --- |
| `LLM` | Generate reply text |
| `TTS` | Speak the reply (`speak` + `getVoiceInfo`) |
| `DASHBOARD_EVENTS_INCOMING` | Receive donation records from donation platforms |
| `NOTIFY` | Warn when LLM / TTS is disabled |
| `STATUS` | Status-bar indicator |

## Development

1. `npm install && npm run build` (or `npm run watch`)
2. In StreamKit+, install the **`dist/`** folder (Settings → Addons → donation platforms)
3. Enable LLM Access and TTS in the main app settings
4. Configure minimum amount, prompt, language, and delay

## Build

```bash
npm install
npm run build
```

Install the `dist/` folder in StreamKit+.

## Release

Push to `main` or run the **Release addon** GitHub Action. The workflow builds and uploads `main.zip`, `manifest.json`, and the icon.

Docs: [StreamKit+ addon developer docs](https://rocketman-streamkit.github.io/types/)
