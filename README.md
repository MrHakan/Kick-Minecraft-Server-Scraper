# Kick Minecraft Server Scraper

A Node.js script that watches live Minecraft streams on Kick.com and posts a Discord webhook alert whenever a stream title, chat message or pinned message shares an Aternos or Exaroton server address.

![Node.js](https://img.shields.io/badge/node.js-18+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Puppeteer](https://img.shields.io/badge/puppeteer-stealth-40B5A4?style=for-the-badge&logo=puppeteer&logoColor=white)
[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue?style=for-the-badge)](LICENSE)

## Features

- Lists every live stream in Kick's Minecraft category (100 per page, lowest viewer count first, following the pagination cursor)
- Checks each stream's title, recent chat history and pinned message for the keywords `aternos` and `exaroton`
- Sends an alert only when the matching text contains an actual `aternos.me` or `exaroton.me` address
- Discord embed with the streamer's Kick link, the source (`BAŞLIK` = title, `CHAT` or `PINNED`) and the message text
- Runs forever: one full scan, then a 10-minute pause, then the next scan
- Uses a headless Chromium (Puppeteer with the stealth plugin) so Kick's API requests are made from a real browser session
- Restarts the browser automatically if a scan crashes

## Requirements

- Node.js 18 or newer (the script uses the built-in `fetch`)
- A Discord webhook URL
- Puppeteer downloads its own Chromium during `npm install`

## Quick start

```bash
git clone https://github.com/MrHakan/Kick-Minecraft-Server-Scraper.git
cd Kick-Minecraft-Server-Scraper
npm install
```

Put your webhook URL in `.env` (the committed file contains only a placeholder):

```env
DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..."
```

Run it:

```bash
node index.js
```

The console logs each page it scans and every alert it sends. Stop it with `Ctrl+C`.

## Configuration

Settings live at the top of `index.js`:

| Setting | Default | Meaning |
| --- | --- | --- |
| `keywords` | `["exaroton", "aternos"]` | Words that make a title or message a candidate |
| `targetDomains` | `["aternos.me", "exaroton.me"]` | A candidate is only sent if it contains one of these |
| `WAIT_TIME` | 10 minutes | Pause between full scans |

The script waits 300 ms between streams and 1 s between result pages.

## Use responsibly

This tool reads Kick's internal web API through an automated browser. Check
Kick's terms of service before running it, keep the request rate low, and do
not use the collected server addresses to harass streamers or their communities.

## License

GPL-3.0. See [LICENSE](LICENSE).
