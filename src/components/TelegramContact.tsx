import type { UserProfile } from '@/types/auth';
import { formatUzbekPhone } from '@/utils/phone';

export function TelegramContact({ user }: { user: UserProfile }) {
  const phone = /^\+998\d{9}$/.test(user.contact) ? formatUzbekPhone(user.contact) : user.contact;
  return (
    <div className="col-span-full rounded-xl border border-[var(--line)] p-3 text-sm">
      <dl className="grid gap-2">
        <div>
          <dt className="text-xs text-[var(--muted)]">Telefon raqami</dt>
          <dd dir="ltr">{phone}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--muted)]">Telegram nomi</dt>
          <dd className="break-all">{user.telegramUsername ? '@' + user.telegramUsername.replace(/^@/, '') : 'Belgilanmagan'}</dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-[var(--muted)]">Bu ma’lumotlar Telegram orqali kirganingizda yangilanadi.</p>
    </div>
  );
}
