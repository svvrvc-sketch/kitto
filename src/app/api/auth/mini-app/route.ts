import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { TELEGRAM_BOT_TOKEN } from '@/lib/telegram-auth';
import { loginDB, table } from '@/lib/telegram-login';
import { issueSession } from '@/lib/telegram-session';

function verifiedUser(raw: unknown) {
  if (!TELEGRAM_BOT_TOKEN || typeof raw !== 'string' || raw.length > 16384)
    return;
  const params = new URLSearchParams(raw);
  const keys = Array.from(params.keys());
  if (new Set(keys).size !== keys.length || keys.some((k) => !/^\w+$/.test(k)))
    return;
  const hash = params.get('hash');
  if (!hash || !/^[a-f0-9]{64}$/.test(hash)) return;
  const check = keys
    .filter((k) => k !== 'hash')
    .sort()
    .map((k) => k + '=' + params.get(k))
    .join('\n');
  const secret = createHmac('sha256', 'WebAppData')
    .update(TELEGRAM_BOT_TOKEN)
    .digest();
  const expected = createHmac('sha256', secret).update(check).digest();
  if (!timingSafeEqual(expected, Buffer.from(hash, 'hex'))) return;
  const issued = Number(params.get('auth_date'));
  const age = Date.now() / 1000 - issued;
  if (!Number.isSafeInteger(issued) || age < -30 || age > 300) return;
  try {
    const u = JSON.parse(params.get('user') || '{}');
    if (!Number.isSafeInteger(u.id) || u.id <= 0 || u.is_bot) return;
    return {
      id: u.id as number,
      name: String(u.first_name || 'Kitobxon'),
      username: u.username || null,
    };
  } catch {
    return;
  }
}

export async function POST(req: Request) {
  if (req.headers.get('x-kitto-login') !== '1')
    return new Response(null, { status: 403 });
  const body = await req.json().catch(() => null);
  const user = verifiedUser(body?.initData);
  if (!user)
    return Response.json(
      { error: 'Telegram orqali Kitto’ni qayta oching.' },
      { status: 401 },
    );
  if (body.verifyOnly === true) {
    return Response.json({ id: user.id }, { headers: { 'Cache-Control': 'no-store' } });
  }
  try {
    const db = loginDB();
    const { data, error } = await db
      .from(table)
      .select('account,telegram_id,phone')
      .eq('telegram_id', user.id)
      .maybeSingle();
    if (error) throw error;
    if (data?.phone && String(data.telegram_id) === String(user.id)) {
      return await issueSession(db, {
        ...data,
        name: user.name,
        username: user.username,
      });
    }
    if (!body.poll) {
      const result = await db.rpc('kitto_begin_login', {
        p_id: user.id,
        p_name: user.name,
        p_username: user.username,
        p_challenge: 'mini:' + randomUUID(),
      });
      if (result.error || !result.data) throw Error('Unavailable');
    }
    return Response.json(
      { contactRequired: true },
      { status: 202, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return Response.json(
      { error: 'Kirishni yakunlab bo‘lmadi. Qayta urining.' },
      { status: 503 },
    );
  }
}
