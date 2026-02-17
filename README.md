# Synapse — On-Device Communication Aid

A Chrome extension that converts fragmented keywords into complete, polished sentences using Chrome's Built-in AI (Gemini Nano). **100% private — all processing happens on your device.**

## Features

- **AI-Powered Sentence Generation** — Type keywords like `water thirsty please` and get three complete sentence options
- **Tone Selection** — Switch between Casual, Polite, and Formal tones
- **Click-to-Copy** — Click any generated sentence to copy it to your clipboard
- **Recent Inputs** — Quickly re-use your last five inputs
- **Dark Mode** — Automatically adapts to your system theme
- **Zero Latency** — On-device processing with no network requests
- **Privacy First** — Your text never leaves your device

## Installation

### Prerequisites

This extension requires **Chrome Canary** (or Chrome 131+) with Built-in AI enabled.

1. Install [Chrome Canary](https://www.google.com/chrome/canary/)
2. Navigate to `chrome://flags` and enable:
   - `#optimization-guide-on-device-model` → **Enabled BypassPerfRequirement**
   - `#prompt-api-for-gemini-nano` → **Enabled**
3. Go to `chrome://components` and click "Check for update" on **Optimization Guide On Device Model**
4. Restart Chrome

### Load the Extension

1. Open `chrome://extensions`
2. Enable **Developer mode** (toggle in top right)
3. Click **Load unpacked**
4. Select the `synapse-extension` folder

## Usage

1. Click the Synapse icon in your Chrome toolbar
2. Type keywords or sentence fragments (e.g., `meeting tomorrow cancel`)
3. Select a tone: **Casual**, **Polite**, or **Formal**
4. Click **Generate Sentences** (or press Enter)
5. Click any result to copy it to your clipboard

## Tech Stack

- Chrome Manifest V3
- Chrome Built-in AI / Prompt API (Gemini Nano)
- Vanilla JS, HTML, CSS
- `chrome.storage.local` for recent inputs

## Privacy

Synapse processes all text locally using Chrome's on-device AI model. **No data is sent to any server.** No analytics, no tracking, no cloud processing.

## License

[MIT](LICENSE)
