# Kick Minecraft Chat Scraper

An automated tool built with Node.js and Puppeteer to monitor Kick.com Minecraft streams and detect specific server IP sharing (like Aternos or Exaroton) in stream chats, titles, and pinned messages.

## Features
- **Live Monitoring**: Constantly scans the Kick Minecraft category for active streams.
- **Deep Chat Inspection**: Reads live chat history, pinned messages, and stream titles for target keywords.
- **Discord Integration**: Automatically sends organized alerts (via Webhooks) containing the streamer's link and the detected message.
- **Cloudflare Bypass**: Utilizes Puppeteer Stealth to bypass Kick's Cloudflare browser challenge.

## Requirements
- Node.js (v18 or higher recommended)
- A Discord Webhook URL

## Installation & Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure the environment**:
   Create a `.env` file in the root directory and add your Discord webhook URL:
   ```env
   DISCORD_WEBHOOK_URL=your_discord_webhook_url_here
   ```

## Usage

Simply run the script:
```bash
node index.js
```

The script will launch a headless browser, navigate to the Minecraft category on Kick, and continuously scan streams. Findings are automatically sent to your configured Discord channel.

## License
ISC
