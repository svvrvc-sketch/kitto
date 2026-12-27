import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { cookieName, loginDB } from './telegram-login';

type VerifiedLogin = {
  account: string;
  telegram_id: number;
  phone: string;
  username: string | null;
  name: string;
};

export async function issueSession(
  db: ReturnType<typeof loginDB>,
  login: VerifiedLogin,
) {
  const admin = db.auth.admin;
  const metadata = {
    kitto_telegram: String(login.telegram_id),
    kitto_phone: login.phone,
    kitto_username: login.username,
  };
  const found = await admin.getUserById(login.account);
  if (found.error && found.error.status !== 404) throw found.error;
  if (
    found.data.user &&
    found.data.user.app_metadata.kitto_telegram !== metadata.kitto_telegram
  )
    throw Error('Account mismatch');
  // Never merge on a self-reported profile phone number or Telegram username.
  const result = found.data.user
    ? await admin.updateUserById(login.account, { app_metadata: metadata })
    : await admin.createUser({
        id: login.account,
        email: randomUUID() + '@telegram.kitto.invalid',
        email_confirm: true,
        app_metadata: metadata,
        user_metadata: { full_name: login.name },
      });
  const user = result.data.user;
  if (result.error || user?.id !== login.account || !user?.email)
    throw Error('Account unavailable');
  const link = await admin.generateLink({
    type: 'magiclink',
    email: user.email,
  });
  if (link.error || link.data.user.id !== login.account)
    throw Error('Login unavailable');
  const response = NextResponse.json(
    { token_hash: link.data.properties.hashed_token },
    { headers: { 'Cache-Control': 'no-store' } },
  );
  response.cookies.set(cookieName, '', { path: '/api/auth', maxAge: 0 });
  return response;
}
