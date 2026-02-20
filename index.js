require('dotenv').config();
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
puppeteer.use(StealthPlugin());

(async () => {
    // --- SETTINGS ---
    const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL;
    const keywords = ["exaroton", "aternos"];
    const targetDomains = ["aternos.me", "exaroton.me"];
    const WAIT_TIME = 10 * 60 * 1000; // 10 minutes
    // ----------------

    let browser;
    let page;

    async function initBrowser() {
        if (browser) await browser.close();
        browser = await puppeteer.launch({
            headless: true,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-blink-features=AutomationControlled',
                '--disable-infobars',
                '--window-size=1280,720',
            ],
        });
        page = await browser.newPage();
        await page.setViewport({ width: 1280, height: 720 });
        await page.setExtraHTTPHeaders({
            'Accept-Language': 'en-US,en;q=0.9',
        });

        // Kick.com Minecraft kategori sayfasını ziyaret ederek Cloudflare cookie'lerini al
        console.log('[INIT] Kick.com Minecraft category page opening, Cloudflare bypassing...');
        await page.goto('https://kick.com/category/minecraft?sort=viewers_low_to_high', { waitUntil: 'networkidle2', timeout: 60000 });
        console.log('[INIT] Browser ready.');
    }

    async function safeFetch(url) {
        try {
            const result = await page.evaluate(async (fetchUrl) => {
                try {
                    const res = await fetch(fetchUrl, {
                        credentials: 'include',
                        headers: {
                            'Accept': 'application/json',
                        }
                    });
                    if (!res.ok) return { error: `${res.status} ${res.statusText}` };
                    const text = await res.text();
                    return { text };
                } catch (e) {
                    return { error: e.message };
                }
            }, url);

            if (result.error) {
                console.warn(`[WARNING] Request failed: ${result.error} → ${url}`);
                return null;
            }

            return JSON.parse(result.text);
        } catch (err) {
            console.error(`[ERROR] safeFetch: ${err.message}`);
            return null;
        }
    }

    async function sendToDiscord(channelName, content, source) {
        const lowerContent = content.toLowerCase();
        if (!targetDomains.some(domain => lowerContent.includes(domain))) return;

        const formattedUrlName = channelName.replace(/_/g, '-');

        const message = {
            content: null,
            embeds: [
                {
                    title: "Found on Kick",
                    description: `**Kick Streamer:** https://kick.com/${formattedUrlName}\n**Source:** ${source}`,
                    color: 5830933,
                    fields: [
                        {
                            name: "Message Content:",
                            value: content.slice(0, 1024) // Discord field limit
                        }
                    ],
                    footer: {
                        text: "Scanned at",
                        icon_url: "https://cdn.discordapp.com/emojis/1474423522540523674.webp?size=96"
                    },
                    timestamp: new Date().toISOString(),
                    thumbnail: {
                        url: "https://cdn.discordapp.com/emojis/1474423522540523674.webp?size=96"
                    }
                }
            ],
            attachments: []
        };

        try {
            const res = await fetch(DISCORD_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(message)
            });
            if (!res.ok) {
                console.error(`[DISCORD ERROR] ${res.status}: ${await res.text()}`);
            } else {
                console.log(`[${new Date().toLocaleTimeString()}] Sent to Discord: ${channelName} (${source})`);
            }
        } catch (err) {
            console.error("Discord Error:", err);
        }
    }

    async function scan() {
        let cursor = null;
        let pageNum = 1;
        console.log(`\n--- [${new Date().toLocaleTimeString()}] Scanning started ---`);

        while (true) {
            let apiUrl = `https://web.kick.com/api/v1/livestreams?limit=100&sort=viewer_count_asc&category_id=10`;
            if (cursor) apiUrl += `&after=${cursor}`;

            console.log(`[SCANNING] Page ${pageNum} requested...`);
            const data = await safeFetch(apiUrl);

            if (!data || !data.data || !data.data.livestreams || data.data.livestreams.length === 0) {
                console.log('[SCANNING] Data not found or end of list reached.');
                break;
            }

            for (let stream of data.data.livestreams) {
                const username = stream.channel?.username;
                const channelId = stream.channel?.id;
                const title = stream.title || '';

                if (!username || !channelId) continue;

                // Title scan
                if (keywords.some(k => title.toLowerCase().includes(k))) {
                    await sendToDiscord(username, title, 'BAŞLIK');
                }

                // Chat history scan
                const chatData = await safeFetch(`https://web.kick.com/api/v1/chat/${channelId}/history`);
                if (chatData?.data?.messages) {
                    for (let msg of chatData.data.messages) {
                        if (msg.content && keywords.some(k => msg.content.toLowerCase().includes(k))) {
                            await sendToDiscord(username, msg.content, 'CHAT');
                        }
                    }

                    const pinned = chatData.data?.pinned_message?.message?.content;
                    if (pinned && keywords.some(k => pinned.toLowerCase().includes(k))) {
                        await sendToDiscord(username, pinned, 'PINNED');
                    }
                }

                await new Promise(r => setTimeout(r, 300)); // Small wait between streams
            }

            cursor = data.data.pagination?.next_cursor;
            if (!cursor) break;
            pageNum++;

            await new Promise(r => setTimeout(r, 1000)); // Rate limit protection
        }

        console.log(`--- [${new Date().toLocaleTimeString()}] Scanning ended. ${WAIT_TIME / 60000} min waiting... ---`);
    }

    // Main loop
    await initBrowser();

    while (true) {
        try {
            await scan();
        } catch (err) {
            console.error(`[CRITICAL ERROR] ${err.message}. Browser restarting...`);
            await initBrowser(); // Error situation browser restart
        }
        await new Promise(r => setTimeout(r, WAIT_TIME));
    }
})();