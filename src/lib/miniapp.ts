const site = 'https://kitto-fakv.vercel.app';
export function appButton(text: string, path: string) {
  return { text, web_app: { url: site + path } };
}
export const miniApp = appButton('Kitto’ni ochish', '/store');
export const botCommands = [
  ['start', 'Bosh menyu'],
  ['catalog', 'Kitob bo‘limlari'],
  ['search', 'Kitob yoki muallif izlash'],
  ['add', 'E’lon joylash'],
  ['saved', 'Saqlanganlar'],
  ['wanted', 'Izlanayotgan kitoblar'],
  ['messages', 'Suhbatlar'],
  ['activity', 'Faoliyat va bildirishnomalar'],
  ['profile', 'Shaxsiy kabinet'],
  ['help', 'Kirish va foydalanish bo‘yicha yordam'],
  ['support', 'Yordam xizmati'],
].map(([command, description]) => ({ command, description }));
