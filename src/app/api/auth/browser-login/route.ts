import { NextRequest, NextResponse } from 'next/server';
import { challengeFor, codeDigest, loginDB } from '@/lib/telegram-login';
import { issueSession } from '@/lib/telegram-session';

export async function POST(req: NextRequest) {
  if (req.headers.get('x-kitto-login') !== '1')
    return new Response(null, { status: 403 });
  const nonce = req.cookies.get('kitto_browser')?.value;
  const body = await req.json().catch(() => null);
  if (!nonce || challengeFor(nonce) !== body?.challenge) {
    return NextResponse.json(
      { error: 'So‘rov eskirgan. Qayta boshlang.' },
      { status: 410 },
    );
  }
  const id = 'web:' + challengeFor(nonce);
  try {
    const db = loginDB();
    const state = await db
      .from('kitto_telegram_login')
      .select('challenge,digest,expires_at')
      .in('challenge', [id, 'deny:' + body.challenge]);
    if (state.error) throw state.error;
    if (state.data?.some((row) => row.challenge.startsWith('deny:'))) {
      return NextResponse.json(
        { error: 'Kirish rad etildi.' },
        { status: 403 },
      );
    }
    if (
      !state.data?.some(
        (row) => row.digest && Date.parse(row.expires_at) > Date.now(),
      )
    ) {
      return new Response(null, {
        status: 202,
        headers: { 'Cache-Control': 'no-store' },
      });
    }
    const { data, error } = await db.rpc('kitto_consume_code', {
      p_challenge: id,
      p_digest: codeDigest(id, 'approved'),
    });
    if (error) throw error;
    if (!data?.length)
      return new Response(null, {
        status: 202,
        headers: { 'Cache-Control': 'no-store' },
      });
    const response = await issueSession(db, data[0]);
    response.cookies.set('kitto_browser', '', { path: '/api/auth', maxAge: 0 });
    return response;
  } catch {
    return NextResponse.json(
      { error: 'Kirishni qayta boshlang.' },
      { status: 503 },
    );
  }
}
