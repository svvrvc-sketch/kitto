// Run from a trusted server only after deploying the corresponding login routes.
const token=process.env.TELEGRAM_BOT_TOKEN;
const secret=process.env.TELEGRAM_WEBHOOK_SECRET;
if (!token || !/^[a-zA-Z0-9_-]{32,256}$/.test(secret ?? '')) {
  throw Error('Configure TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET first.');
}
const url='https://kitto-fakv.vercel.app/api/telegram-webhook?login=v1';
async function telegram(method,body) {
  const response=await fetch('https://api.telegram.org/bot'+token+'/'+method,{
    method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',body:JSON.stringify(body)
  });
  const data=await response.json();
  if (!response.ok || !data.ok) throw Error('Telegram did not accept '+method);
  return data.result;
}
try {
  const bot=await telegram('getMe',{});
  if (bot.username?.toLowerCase()!=='kittouzbot') throw Error();
  const old=await telegram('getWebhookInfo',{});
  if (old.url && old.url!==url && old.url!==url.split('?')[0]) {
    console.error('Bot already uses another webhook. Check the existing deployment first.');
    process.exitCode=1;
  } else {
    await telegram('setWebhook',{url,secret_token:secret,drop_pending_updates:false});
    if ((await telegram('getWebhookInfo',{})).url!==url) throw Error();
    console.log('Kitto webhook registered.');
  }
} catch {
  console.error('Could not confirm @kittouzbot webhook registration.');
  process.exitCode=1;
}
