import { miniApp } from '@/lib/miniapp';
import {
  ensureTelegramWebhook,
  botCommandsReady,
} from '@/lib/telegram-webhook-setup';
import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import {
  loginSymbols,
  challengeFor,
  cookieName,
  loginDB,
} from '@/lib/telegram-login';
import { TELEGRAM_BOT_USERNAME } from '@/lib/telegram-auth';

export async function POST(req: NextRequest) {
  if (req.headers.get('x-kitto-login') !== '1')
    return new NextResponse(null, { status: 403 });
  try {
    loginDB();
    const menuStatus = await ensureTelegramWebhook(req);
    const browser = req.nextUrl.searchParams.get('mode') === 'browser';
    const nonce = browser
      ? randomBytes(32).toString('base64url')
      : req.cookies.get(cookieName)?.value ||
        randomBytes(32).toString('base64url');
    const response = NextResponse.json(
      {
        miniApp:
          menuStatus === 'ready'
            ? { status: menuStatus, type: 'web_app', url: miniApp.web_app.url }
            : { status: menuStatus },
        ...(browser
          ? {
              symbols: loginSymbols(challengeFor(nonce)),
              challenge: challengeFor(nonce),
            }
          : {}),
        link:
          'https://t.me/' +
          TELEGRAM_BOT_USERNAME +
          (browser ? '?start=web_' : '?start=login_') +
          challengeFor(nonce),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
    if (botCommandsReady()) response.headers.set('X-Kitto-Commands', 'ready');
    if (menuStatus === 'ready')
      response.headers.set('X-Kitto-Mini-App', 'ready');
    response.cookies.set(browser ? 'kitto_browser' : cookieName, nonce, {
      httpOnly: true,
      sameSite: 'lax',
      secure: new URL(req.url).protocol === 'https:',
      maxAge: browser ? 300 : 900,
      path: '/api/auth',
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: 'Telegram orqali kirish hozircha sozlanmagan.' },
      { status: 503 },
    );
  }
}
