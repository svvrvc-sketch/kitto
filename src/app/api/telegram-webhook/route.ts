import { sections } from '@/lib/admin-model';
import { botMenu } from '@/lib/bot-menu';
import { deliver, telegramRequest } from '@/lib/notices';
import { approveBrowser, authenticWebhook, telegramLogin, loginDB } from '@/lib/telegram-login';
import { adminId, adminMenu } from '@/lib/telegram-admin';

const ok = () => Response.json({ ok: true });
const send = (id: number, text: string, reply_markup?: object) =>
  telegramRequest('sendMessage', {
    chat_id: id,
    text,
    parse_mode: 'HTML',
    reply_markup,
  });

async function showMenu(
  id: number,
  command: string,
  query = '',
  messageId?: number,
) {
  const admin = String(id) === adminId;
  let page = botMenu(command, query);
  if (command==='admin'||command==='stats'||Object.hasOwn(sections,command)) {
    if(admin) page=await adminMenu(command);
    else page.text='Bu bo‘lim faqat administrator uchun.';
  } else if(admin && command==='start'){
    page.reply_markup.inline_keyboard.push([{text:'Admin paneli',callback_data:'menu:admin'}]);
  }
  if (messageId) {
    await telegramRequest('editMessageText', {
      chat_id: id,
      message_id: messageId,
      parse_mode: 'HTML',
      ...page,
    });
  } else await send(id, page.text, page.reply_markup);
}

export async function POST(req: Request) {
  if (!authenticWebhook(req.headers.get('x-telegram-bot-api-secret-token')))
    return new Response(null, { status: 403 });
  try {
    const update = await req.json();
    const callback = update.callback_query;
    if (callback) {
      const chat = callback.message?.chat;
      if (chat?.type !== 'private' || chat.id !== callback.from?.id)
        return ok();
      const answer = (text?: string) =>
        telegramRequest('answerCallbackQuery', {
          callback_query_id: callback.id,
          ...(text ? { text, show_alert: true } : {}),
        });
      const approval=/^(allow|deny):([\w-]{43})$/.exec(callback.data || '');
      if (approval) {
        const allow=approval[1]==='allow';
        const okNow=await approveBrowser(chat.id,'web:'+approval[2],allow);
        const text=!okNow ? 'So‘rov eskirgan yoki yakunlangan.' :
          allow ? 'Tasdiqlandi. Kirishni boshlagan brauzer oynasiga qayting.' : 'Kirish rad etildi.';
        await answer(text);
        await telegramRequest('editMessageText',{
          chat_id:chat.id,message_id:callback.message.message_id,text,
          reply_markup:{inline_keyboard:[]}
        });
        return ok();
      }
      const page = /^menu:([a-z]+)$/.exec(callback.data)?.[1];
      if (page) {
        await answer();
        await showMenu(chat.id, page, '', callback.message.message_id);
        return ok();
      }
      const id = /^accept:([0-9]{1,18})$/.exec(callback.data)?.[1];
      if (!id) {
        await answer('Menyuni /start orqali yangilang.');
        return ok();
      }
      const db = loginDB();
      const { data, error } = await db.rpc('kitto_bot_accept', {
        notice_id: id,
        telegram: String(chat.id),
      });
      await answer(
        error
          ? 'Tasdiqlanmadi. Saytda tekshiring.'
          : data
            ? 'Almashuv tasdiqlandi.'
            : 'Taklif endi mavjud emas.',
      );
      if (data) {
        const { data: notice } = await db
          .from('reader_notices')
          .select('recipient')
          .eq('id', id)
          .single();
        if (notice) await deliver(notice.recipient);
      }
      return ok();
    }
    const message = update.message;
    const id = message?.chat?.id;
    if (!Number.isSafeInteger(id) || message.from?.is_bot) return ok();
    const text = String(message.text || '').trim();
    if (message.chat.type !== 'private' || id !== message.from?.id) {
      if (/^\/start(?:@kittouzbot)?$/i.test(text))
        await send(id, 'https://t.me/kittouzbot?start=app');
      return ok();
    }
    if (await telegramLogin(message, send)) return ok();
    const match = /^\/(\w+)(?:@kittouzbot)?(?:\s+([\s\S]*))?$/i.exec(text);
    const legacy: Record<string, string> = {
      sayt: 'site',
      'saytni ochish': 'site',
      'sayt statistikasi': 'stats',
      statistika: 'stats',
      'support maʼlumotlari': 'support',
      yordam: 'help',
    };
    const command =
      match?.[1].toLowerCase() ||
      legacy[text.toLowerCase()] ||
      (text.startsWith('/') ? 'unknown' : text ? 'search' : 'help');
    await showMenu(id, command, match ? (match[2] || '').trim() : text);
    return ok();
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
