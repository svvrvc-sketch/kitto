import { appButton, miniApp } from './miniapp';
import { SUPPORT_PHONE, SUPPORT_TELEGRAM } from './support';

const button = (text: string, page: string) => ({
  text,
  callback_data: 'menu:' + page,
});
const home = [button('Bosh menyu', 'start')];
const shortcuts = {
  add: appButton('Kitob joylash', '/add-book'),
  saved: appButton('Kerakli kitoblar', '/wishlist'),
  messages: appButton('Suhbatlar', '/messages'),
  activity: appButton('Faoliyat', '/activity'),
  profile: appButton('Shaxsiy kabinet', '/cabinet'),
};
type Button =
  | ReturnType<typeof appButton>
  | ReturnType<typeof button>
  | { text: string; url: string };
function page(text: string, ...rows: Button[][]) {
  return { text, reply_markup: { inline_keyboard: rows } };
}

export function botMenu(command: string, admin = false, query = '') {
  if (command === 'site')
    return page('Kitto ilovasini Telegram ichida oching.', [miniApp], home);
  if (command === 'catalog')
    return page(
      '<b>Kitoblar katalogi</b>\nQaysi bo‘limni ko‘rmoqchisiz?',
      [
        appButton('Sotib olish', '/catalog/sale'),
        appButton('Sovg‘aga olish', '/catalog/gift'),
      ],
      [
        appButton('Almashish', '/catalog/permanent'),
        appButton('Ijaraga olish', '/catalog/rent'),
      ],
      [appButton('Bepul mutolaa', '/catalog/temporary'), shortcuts.saved],
      [appButton('Kitob do‘konlari', '/shops'), appButton('Savat', '/cart')],
      home,
    );
  if (command === 'help')
    return page(
      '<b>Kitto’dan foydalanish</b>\n\nKitob izlash uchun nomini yoki muallifini shu yerga yozing.\n\nKirish uchun ilovada «Kirish»ni tanlang va bot havolasini oching. Birinchi safar o‘z raqamingizni tugma bilan ulashing. Kodni kirishni boshlagan oynaga qaytib kiriting.\n\nKodni botga ham, boshqa odamlarga ham yubormang.',
      [
        appButton('Qo‘llanma', '/how-it-works'),
        appButton('Xavfsizlik', '/safety'),
      ],
      [button('Yordam xizmati', 'support')],
      home,
    );
  if (command === 'support')
    return page(
      '<b>Yordam xizmati</b>\n' +
        SUPPORT_PHONE +
        '\n\nSavolingizni yozing. Kirish kodini yubormang.',
      [
        { text: 'Operatorga yozish', url: 'https://t.me/' + SUPPORT_TELEGRAM },
        appButton('Savollar', '/faq'),
      ],
      home,
    );
  if (command === 'search') {
    if (!query)
      return page(
        '<b>Kitob qidirish</b>\nKitob nomini yoki muallifini yozing. Masalan, «Ufq» yoki «Said Ahmad».',
        [miniApp],
        home,
      );
    if (
      /^[+\d\s()-]+$/.test(query) ||
      /\b\d{6}\b/.test(query) ||
      query.includes('://')
    )
      return page(
        'Kirish kodini faqat Kitto ilovasiga kiriting. Qidirish uchun kitob yoki muallif nomini yozing.',
        home,
      );
    if (query.length > 100)
      return page(
        'Kitob yoki muallif nomini 100 belgigacha qisqartiring.',
        home,
      );
    const title = query
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
    return page(
      '<b>Katalogdan izlash</b>\n«' + title + '»',
      [
        appButton(
          'Natijalarni ko‘rish',
          '/catalog?q=' + encodeURIComponent(query),
        ),
      ],
      home,
    );
  }
  if (Object.hasOwn(shortcuts, command)) {
    const action = shortcuts[command as keyof typeof shortcuts];
    return page(
      '<b>' + action.text + '</b>\nDavom etish uchun Kitto’ni oching.',
      [action],
      home,
    );
  }
  if (command !== 'start')
    return page('Bu buyruq topilmadi. Menyudan bo‘lim tanlang.', home);
  return page(
    '<b>Kitto</b>\nKitob toping, o‘qing va ulashing.\n\nQidirish uchun kitob nomini yoki muallifini yozing.',
    [miniApp],
    [button('Bo‘limlar', 'catalog'), shortcuts.add],
    [shortcuts.saved, shortcuts.messages],
    [shortcuts.profile, shortcuts.activity],
    [
      button('Yordam', 'help'),
      ...(admin ? [button('Statistika', 'stats')] : []),
    ],
  );
}
