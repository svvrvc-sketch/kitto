import { loginDB } from './telegram-login';
import { telegramRequest } from './notices';

// Never derive this destination from chat contents or mutable profile fields.
export const adminId = process.env.TELEGRAM_ADMIN_CHAT_ID || '5111794979';

export async function getLiveSiteStats() {
  const db = loginDB();
  const total = async (table: string, status?: string) => {
    const query = db.from(table).select('*', { count: 'exact', head: true });
    const { count, error } = await (status
      ? query.eq('status', status)
      : query);
    return error || count === null
      ? '—'
      : count.toLocaleString('en-US').replaceAll(',', ' ');
  };
  const [users, books, active, swapped, reading, votes] = await Promise.all([
    total('profiles'),
    total('books'),
    total('books', 'active'),
    total('books', 'swapped'),
    total('books', 'temporarily_given'),
    db.from('regional_votes').select('votes_count'),
  ]);
  const count =
    votes.data?.reduce((sum, r) => sum + Number(r.votes_count || 0), 0) ?? '—';
  return [
    '<b>Kitto statistikasi</b>',
    'Kitobxonlar — ' + users,
    'Kitoblar — ' + books,
    'Faol e’lonlar — ' + active,
    'Almashilgan — ' + swapped,
    'Mutolaada — ' + reading,
    'Hududlar bo‘yicha ovozlar — ' + count,
  ].join('\n');
}

export async function notifyAdminNewUser() {
  await telegramRequest('sendMessage', {
    chat_id: adminId,
    text: 'Kitto’da yangi kitobxon ro‘yxatdan o‘tdi.',
  });
}
