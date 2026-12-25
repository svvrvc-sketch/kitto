import { loginDB } from './telegram-login';
import { TELEGRAM_BOT_TOKEN } from './telegram-auth';

interface Notice {
  notice: number;
  chat_id: string;
  kind: 'chat' | 'wish' | 'accepted' | 'manual' | 'due';
  ref: string;
  proposal: string | null;
}
export async function telegramRequest(method: string, payload: object) {
  const response = await fetch(
    'https://api.telegram.org/bot' + TELEGRAM_BOT_TOKEN + '/' + method,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    },
  );
  if (!response.ok || !(await response.json()).ok)
    throw Error('Telegram unavailable');
}
export async function deliver(sender: string | null) {
  const db = loginDB();
  const { data, error } = await db.rpc('kitto_claim', { sender });
  if (error) throw Error('Cannot load pending notices');
  const rows: Notice[] = data || [];
  const status = await Promise.allSettled(
    rows.map(async (n) => {
      const site = 'https://kitto-fakv.vercel.app';
      const chat = n.kind === 'chat' || n.kind === 'accepted';
      const url =
        site +
        (chat ? '/messages?thread=' : '/book/') +
        encodeURIComponent(n.ref);
      const labels = {
        wish: 'Istaklaringizdagi kitob katalogga qo‘shildi.',
        chat: 'Sizga yangi xabar keldi.',
        accepted: 'Almashuv taklifingiz qabul qilindi.',
        manual: 'Kitob egasi qaytarish muddatini eslatmoqda.',
        due: 'Kitobni qaytarish muddati yaqinlashdi.',
      };
      let text = labels[n.kind];
      if (n.proposal) {
        const { data: tx } = await db
          .from('exchange_transactions')
          .select('target_book_id,initiator_book_id')
          .eq('id', n.proposal)
          .eq('status', 'pending')
          .maybeSingle();
        if (!tx) return;
        const { data: books, error } = await db
          .from('books')
          .select('title,id')
          .in('id', [tx.target_book_id, tx.initiator_book_id]);
        if (error || books?.length !== 2) throw Error('Missing proposal');
        const title = (id: string) =>
          books.find((b) => b.id === id)?.title.slice(0, 100);
        text =
          '«' +
          title(tx.target_book_id) +
          '» uchun «' +
          title(tx.initiator_book_id) +
          '» taklif qilindi. Tasdiqlasangiz, ikkala kitob ham band qilinadi.';
      } else if (!chat) {
        const { data: book } = await db
          .from('books')
          .select('title')
          .eq('id', n.ref)
          .maybeSingle();
        if (book) text += '\n' + book.title.slice(0, 150);
      }
      await telegramRequest('sendMessage', {
        chat_id: n.chat_id,
        text,
        reply_markup: {
          inline_keyboard: [
            [{ text: 'Kitto’da ochish', web_app: { url } }],
            ...(n.proposal
              ? [
                  [
                    {
                      text: 'Almashuvni tasdiqlash',
                      callback_data: 'accept:' + n.notice,
                    },
                  ],
                ]
              : []),
          ],
        },
      });
      const { error: mark } = await db
        .from('reader_notices')
        .update({ sent: new Date().toISOString() })
        .eq('id', n.notice);
      if (mark) throw Error('Delivery status unavailable');
    }),
  );
  return {
    count: rows.length,
    failed: status.filter((s) => s.status === 'rejected').length,
  };
}
