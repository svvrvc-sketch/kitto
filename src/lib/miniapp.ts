const site = 'https://kitto-fakv.vercel.app';
export function appButton(text: string, path: string) {
  return { text, web_app: { url: site + path } };
}
export const miniApp = appButton('Kitto’ni ochish', '/catalog');
export const botCommands = [
  ['start', 'Bosh menyu'],
  ['catalog', 'Kitob bo‘limlari'],
  ['search', 'Kitob yoki muallif izlash'],
  ['add', 'Kitob joylash'],
  ['saved', 'Saqlanganlar'],
  ['wanted', 'Kerakli kitoblar'],
  ['messages', 'Suhbatlar'],
  ['activity', 'Faoliyat va bildirishnomalar'],
  ['profile', 'Shaxsiy kabinet'],
  ['help', 'Kirish va foydalanish bo‘yicha yordam'],
  ['support', 'Yordam xizmati'],
].map(([command, description]) => ({ command, description }));
