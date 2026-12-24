# Kitto Telegram login

Sayt foydalanuvchidan faqat olti xonali kodni so‘raydi. Botni aynan Kitto tugmasidan ochish kerak. Oddiy /start saytdagi kirish havolasiga yo‘naltiradi. Telegram raqamni birinchi marta foydalanuvchi o‘z kontaktini ulashganda beradi. Keyingi safar sayt havolasi bilan Start bosilsa kod yuboriladi.

## Ishga tushirish

1. @BotFather orqali oldingi @kittouzbot tokenini bekor qilib yangisini oling. Avvalgi qiymat Git tarixida qolgan.
2. Kitto Supabase loyihasiga `supabase/migrations/202612240001_telegram_login.sql` migratsiyasini qo‘llang. Login holati faqat serverga ochiq. Telegram ID, ism va tasdiqlangan telefon keyingi kirishlar uchun saqlanadi.
3. Vercel kitto-fakv loyihasida NEXT_PUBLIC_SUPABASE_URL va NEXT_PUBLIC_SUPABASE_ANON_KEY shu loyihaga tegishli bo‘lishi kerak. SUPABASE_SERVICE_ROLE_KEY, TELEGRAM_BOT_TOKEN va TELEGRAM_WEBHOOK_SECRET faqat serverda saqlanadi. Webhook uchun mustaqil, tasodifiy 64 ta hex belgidan iborat qiymat ishlating.
4. Supabase Auth email provayderi faol bo‘lishi kerak. Telegram foydalanuvchisi uchun ichki tasodifiy .invalid manzil ishlatiladi. Email xabari yuborilmaydi. Mavjud Google hisobiga telefon bo‘yicha avtomatik birlashtirish yo‘q. Google orqali yangi kirish olib tashlangan. Eski sessiyalar majburan yopilmaydi.
5. Polling jarayonini to‘xtating. Yangi kod Vercel production muhitiga chiqqach kitto-fakv.vercel.app/login ochilganda server bot nomini tekshiradi, webhookni o‘rnatadi va ulanishni tekshiradi. Boshqa sayt webhooki avtomatik almashtirilmaydi. Sirni almashtirganda scripts/register-login-webhook.mjs yordamida webhookni qayta ro‘yxatdan o‘tkazing.
6. Toza brauzerda /login orqali Telegramni oching. Avval kontaktga rozilik, keyingi safar esa faqat Start talab qilinishini tekshiring. Kod 5 daqiqa, 5 urinish va bir marta kirish uchun amal qiladi. Yangi kod oralig‘i 30 soniya. Kontaktni noto‘g‘ri akkauntga bog‘lamaslik uchun Telegram hisobini boshqalarga bermang.

## Lokal tekshiruv

`tsx` va `@electric-sql/pglite` o‘rnatilgan test muhitida `tsx tests/telegram.mjs` SQL va API oqimini tekshiradi. Telegram va Supabase Auth javoblari testda simulyatsiya qilinadi. Chromium va Python Playwright bilan `python tests/login.py 3251 /tmp/login` 3251-portdagi lokal saytni tekshiradi. Jonli kod yoki haqiqiy foydalanuvchi ma’lumotlari kerak emas.
