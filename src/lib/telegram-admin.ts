import { appButton } from './miniapp';
import { label, sections, type Snapshot } from './admin-model';
import { loginDB } from './telegram-login';
import { telegramRequest } from './notices';

// Never derive this destination from chat contents or mutable profile fields.
export const adminId = process.env.TELEGRAM_ADMIN_CHAT_ID || '5111794979';

const menu = (text: string, key: string) => ({
  text,
  callback_data: 'menu:' + key,
});
const escapeText = (s: string) =>
  s
    .slice(0, 60)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

export async function adminMenu(command: string) {
  const { data, error } = await loginDB().rpc('kitto_admin_snapshot');
  if (error || !data) throw Error('Statistics unavailable');
  const d: Snapshot = data;
  const section = Object.hasOwn(sections, command)
    ? (command as keyof typeof sections)
    : null;
  const rows = [
    [menu('Hisoblar', 'members'), menu('E’lonlar', 'listings')],
    [menu('So‘rovlar', 'tickets'), menu('Izlanmoqda', 'searches')],
    [menu('Amallar tarixi', 'history'), menu('Umumiy statistika', 'stats')],
    [
      appButton(
        'Panelni ochish',
        '/admin' + (section ? '?tab=' + section : ''),
      ),
    ],
    [menu('Yangilash', command), menu('Bosh menyu', 'start')],
  ];
  const lines = section
    ? [
        '<b>' + sections[section] + '</b>',
        ...(d[section].length
          ? d[section]
              .slice(0, 6)
              .map(
                (r) =>
                  escapeText(r.title) + ' · ' + escapeText(label(r.status)),
              )
          : ['Hozircha ma’lumot yo‘q.']),
      ]
    : [
        '<b>Kitto · Admin paneli</b>',
        'Hisoblar — ' + d.users + ' · Profillar — ' + d.profiles,
        'Tasdiqlangan — ' + d.confirmed,
        '7 kunda yangi — ' + d.joined + ' · Kirgan — ' + d.signed,
        '',
        'Kitoblar — ' + d.books + ' · Faol — ' + d.active,
        'Yakunlangan — ' + d.swapped + ' · Mutolaada — ' + d.reading,
        'So‘rovlar — ' + d.requests + ' · Kutilmoqda — ' + d.pending,
        'Izlanayotgan kitoblar — ' + d.wanted,
        'Hududlar bo‘yicha ovozlar — ' + d.votes,
      ];
  lines.push(
    '',
    new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Tashkent' }) +
      ' · Toshkent',
  );
  return { text: lines.join('\n'), reply_markup: { inline_keyboard: rows } };
}

export async function notifyAdminNewUser() {
  await telegramRequest('sendMessage', {
    chat_id: adminId,
    text: 'Kitto’da yangi kitobxon ro‘yxatdan o‘tdi.',
  });
}
