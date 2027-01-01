// ==============================================================================
// Kitto.uz — Telegram Bot Runner (Terminal Polling Service)
// ==============================================================================

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const hookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
if (!BOT_TOKEN || !hookSecret) throw Error('Bot configuration missing');
const SITE_URL = 'https://kitto-fakv.vercel.app';
const TG_API = 'https://api.telegram.org/bot'+BOT_TOKEN;

// Polling and webhook deployments share the same authorization and menus.
async function processUpdate(update) {
  const response = await fetch(SITE_URL+'/api/telegram-webhook',{
    method:'POST', headers:{'Content-Type':'application/json','X-Telegram-Bot-Api-Secret-Token':hookSecret},
    body:JSON.stringify(update),redirect:'error'
  });
  if (!response.ok) throw Error('Webhook failed');
}

async function startPolling() {
  let offset = 0;
  while (true) {
    try {
      const res = await fetch(`${TG_API}/getUpdates?offset=${offset}&timeout=25`);
      if (!res.ok) {
        console.warn(`[getUpdates HTTP ${res.status}] retrying in 3s...`);
        await new Promise((r) => setTimeout(r, 3000));
        continue;
      }

      const data = await res.json();
      if (data.ok && Array.isArray(data.result)) {
        for (const update of data.result) {
          offset = update.update_id + 1;
          await processUpdate(update);
        }
      }
    } catch (e) {
      console.error('[Polling Loop Error]:', e.message);
      await new Promise((r) => setTimeout(r, 4000));
    }
  }
}

startPolling();
