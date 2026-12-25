/* eslint-disable @typescript-eslint/no-explicit-any */
import { appKeyboard, miniApp } from '@/lib/miniapp';
import { deliver,telegramRequest } from '@/lib/notices';
import { authenticWebhook, telegramLogin,loginDB } from '@/lib/telegram-login';
import { NextResponse } from 'next/server';
import {
  TELEGRAM_BOT_TOKEN,

  registerUserChatId,
  normalizeUsername,
  normalizePhone,
} from '@/lib/telegram-auth';
import {
  ADMIN_USERNAME,
  ADMIN_PHONE,
  SUPPORT_PHONE,
  SUPPORT_TELEGRAM,
  setAdminChatId,
  getLiveSiteStats,
} from '@/lib/telegram-admin';

export async function POST(req: Request) {
  if (!authenticWebhook(req.headers.get('x-telegram-bot-api-secret-token'))) {
    return new NextResponse(null,{status:403});
  }
  try {
    const update = await req.json();

    const callback = update.callback_query;
    if (callback) {
      const id = /^accept:([0-9]{1,18})$/.exec(callback.data || '')?.[1];
      if (!id || callback.message?.chat.type !== 'private' || callback.message.chat.id !== callback.from?.id) {
        return NextResponse.json({ok:true});
      }
      const db=loginDB();
      const {data,error}=await db.rpc('kitto_bot_accept',{notice_id:id,telegram:String(callback.from.id)});
      await telegramRequest('answerCallbackQuery',{callback_query_id:callback.id,show_alert:true,
        text:error?'Tasdiqlanmadi. Saytda tekshiring.':data?'Almashuv tasdiqlandi.':'Taklif endi mavjud emas.'});
      if(data){
        const {data:notice}=await db.from('reader_notices').select('recipient').eq('id',id).single();
        if(notice)await deliver(notice.recipient);
      }
      return NextResponse.json({ok:true});
    }
    const message = update.message;
    if (!message) {
      return NextResponse.json({ ok: true });
    }

    const chatId = message.chat?.id;
    const fromUser = message.from;
    const text: string = (message.text || '').trim();

    if (!chatId) return NextResponse.json({ ok: true });

    if (await telegramLogin(message,sendMessage)) return NextResponse.json({ok:true});

    const rawUsername = fromUser?.username ? normalizeUsername(fromUser.username) : '';
    const rawContactPhone = message.contact?.phone_number ? normalizePhone(message.contact.phone_number) : '';
    const textPhone = normalizePhone(text);

    // Register user's chat_id
    if (rawUsername) {
      registerUserChatId(rawUsername, chatId);
    }
    if (rawContactPhone) {
      registerUserChatId(rawContactPhone, chatId);
    }

    // Check if this is Admin (@svrvc or +998337533373)
    const isAdmin =
      rawUsername === ADMIN_USERNAME.toLowerCase() ||
      rawContactPhone === normalizePhone(ADMIN_PHONE) ||
      textPhone === normalizePhone(ADMIN_PHONE);

    if (isAdmin) {
      setAdminChatId(chatId);
    }

    // 1. Handle Admin Stats Request: "/stats" or "Sayt statistikasi"
    if (text === '/stats' || text.includes('Statistika') || text.includes('statistika')) {
      const stats = await getLiveSiteStats();
      await sendMessage(chatId, stats.formattedText, getAdminKeyboard());
      return NextResponse.json({ ok: true });
    }

    // 2. Handle Support / Help Command: "/support", "/help", or "Support"
    if (text === '/support' || text === '/help' || text.includes('Support') || text.includes('support') || text.includes('Yordam')) {
      const supportText =
        `<b>Kitto.uz — Qoʻllab-quvvatlash xizmati</b>\n\n` +
        `Qandaydir savol va takliflar boʻlsa, biz bilan bogʻlaning:\n\n` +
        `<b>Telefon:</b> <code>${SUPPORT_PHONE}</code>\n` +
        `<b>Telegram:</b> @${SUPPORT_TELEGRAM}\n\n` +
        `<i>Biz har doim yordam berishga tayyormiz!</i>`;

      await sendMessage(
        chatId,
        supportText,
        isAdmin ? getAdminKeyboard() : undefined
      );
      return NextResponse.json({ ok: true });
    }

    if (text.startsWith('/start') || text.includes('Saytni ochish') || text === '/site' || text.toLowerCase() === 'sayt') {
      if (message.chat.type === 'private') {
        await sendMessage(chatId, '<b>Kitto</b>\nKitoblarni toping, saqlang va almashing.', isAdmin ? getAdminKeyboard() : appKeyboard);
      } else {
        await sendMessage(chatId, 'https://t.me/kittouzbot?start=app');
      }
      return NextResponse.json({ok:true});
    }

    // Default reply for admin
    if (isAdmin) {
      await sendMessage(
        chatId,
        `<b>Kitto Boshqaruv Paneli</b>\n\nQuyidagi tugmalardan birini tanlang:`,
        getAdminKeyboard()
      );
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ok:false},{status:503});
  }
}

function getAdminKeyboard() {
  return {
    keyboard: [
      [miniApp],
      [{ text: 'Sayt statistikasi' }],
      [{ text: 'Support maʼlumotlari' }],
    ],
    resize_keyboard: true,
    persistent: true,
  };
}

async function sendMessage(chatId: number | string, text: string, replyMarkup?: any) {
  const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        reply_markup: replyMarkup,
      }),
    });
  if (!response.ok) throw Error('Telegram unavailable');
}
