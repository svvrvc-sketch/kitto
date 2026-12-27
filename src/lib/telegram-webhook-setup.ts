import { botCommands, miniApp } from './miniapp';
import { TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME } from './telegram-auth';

const host = 'kitto-fakv.vercel.app';
const target = 'https://' + host + '/api/telegram-webhook';
let setup: Promise<string> | undefined;
let commandsReady = false;

async function register() {
  async function call(method: string, body: Record<string, unknown> = {}) {
    const response = await fetch(
      'https://api.telegram.org/bot' + TELEGRAM_BOT_TOKEN + '/' + method,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!response.ok) throw Error('Telegram unavailable');
    const data = await response.json();
    if (!data.ok) throw Error('Telegram rejected request');
    return data.result;
  }
  const [bot, info] = await Promise.all([
    call('getMe'),
    call('getWebhookInfo'),
  ]);
  if (bot.username?.toLowerCase() !== TELEGRAM_BOT_USERNAME)
    throw Error('Wrong bot');
  // Mark this configuration revision without putting the secret into the URL.
  const url = target + '?login=v1';

  if (info.url && info.url !== target && info.url !== url)
    throw Error('Another webhook is active');
  if (info.url !== url || !info.allowed_updates?.includes('callback_query')) {
    await call('setWebhook', {
      url,
      secret_token: process.env.TELEGRAM_WEBHOOK_SECRET,
      allowed_updates: ['message', 'callback_query'],
      drop_pending_updates: false,
    });
    const current = await call('getWebhookInfo');
    if (
      current.url !== url ||
      !current.allowed_updates?.includes('callback_query')
    )
      throw Error('Webhook not registered');
  }
  // Updating the command list must not prevent OTP delivery.
  const sameCommands = (items: { command: string; description: string }[]) =>
    items.length === botCommands.length &&
    botCommands.every(
      (cmd, i) =>
        cmd.command === items[i].command &&
        cmd.description === items[i].description,
    );
  try {
    const current = await call('getMyCommands');
    if (!sameCommands(current)) {
      await call('setMyCommands', { commands: botCommands });
      commandsReady = sameCommands(await call('getMyCommands'));
    } else commandsReady = true;
  } catch {
    commandsReady = false;
  }
  // The login handshake must remain available during a menu API outage.
  try {
    const matches = (button: {
      type: string;
      text?: string;
      web_app?: { url: string };
    }) =>
      button.type === 'web_app' &&
      button.text === miniApp.text &&
      button.web_app?.url === miniApp.web_app.url;
    if (matches(await call('getChatMenuButton'))) return 'ready';
    await call('setChatMenuButton', {
      menu_button: { type: 'web_app', ...miniApp },
    });
    const result = await call('getChatMenuButton');
    return matches(result)
      ? 'ready'
      : result.type === 'web_app' && result.web_app?.url === miniApp.web_app.url
        ? 'ready'
        : 'pending';
  } catch {
    return 'unavailable';
  }
}

export async function ensureTelegramWebhook(request: Request) {
  if (process.env.VERCEL_ENV !== 'production') return 'inactive';
  if (
    new URL(request.url).hostname !== host &&
    request.headers.get('host') !== host
  )
    return 'other-host';
  setup ??= register().catch((error) => {
    setup = undefined;
    throw error;
  });
  const ready = await setup;
  if (ready !== 'ready' || !commandsReady) setup = undefined;
  return ready;
}

export function botCommandsReady() {
  return commandsReady;
}
