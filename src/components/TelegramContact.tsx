import { Phone, AtSign, LockKeyhole } from 'lucide-react';
import type { UserProfile } from '@/types/auth';
import { formatUzbekPhone } from '@/utils/phone';

export function TelegramContact({ user }: { user: UserProfile }) {
  const phone = /^\+998\d{9}$/.test(user.contact) ? formatUzbekPhone(user.contact) : user.contact;
  return (
    <div className="contact-fields col-span-full min-w-0 text-sm">
      <dl className="grid gap-2">
        <div>
          <Phone aria-hidden size={18} />
          <dt className="text-xs text-[var(--muted)]">Telefon raqami</dt>
          <dd dir="ltr">{phone || 'Belgilanmagan'}</dd>
        </div>
        <div>
          <AtSign aria-hidden size={18} />
          <dt className="text-xs text-[var(--muted)]">Telegram nomi</dt>
          <dd className="break-all">{user.telegramUsername ? '@' + user.telegramUsername.replace(/^@/, '') : 'Belgilanmagan'}</dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-[var(--muted)]"><LockKeyhole size={14} aria-hidden />{user.provider === 'telegram' ? 'Telegram orqali kirganingizda yangilanadi.' : 'Aloqa ma’lumotlarini tahrirlab bo‘lmaydi.'}</p>
    </div>
  );
}
