import { NextRequest, NextResponse } from 'next/server';
import { issueSession } from '@/lib/telegram-session';
import { challengeFor,codeDigest,cookieName,loginDB } from '@/lib/telegram-login';

const failure = (error:string,status=400) => NextResponse.json({error},{status});

export async function POST(req:NextRequest) {
  if (req.headers.get('x-kitto-login') !== '1') return failure('So‘rov rad etildi.',403);
  const nonce=req.cookies.get(cookieName)?.value;
  if (!nonce) return failure('Bot havolasini shu brauzerda qayta oching.',410);
  const code=(await req.json().catch(()=>null))?.code;
  if (typeof code!=='string' || !/^\d{6}$/.test(code)) return failure('6 xonali kodni kiriting.');
  try {
    const db=loginDB();
    const id=challengeFor(nonce);
    const {data,error}=await db.rpc('kitto_consume_code',{p_challenge:id,p_digest:codeDigest(id,code)});
    if (error) throw error;
    const login=data?.[0];
    if (!login) return failure('Kod noto‘g‘ri yoki eskirgan. Yangi kodni bot orqali oling.');
    return await issueSession(db,login);
  } catch {
    return failure('Kirish xizmati vaqtincha ishlamayapti. Botdan yangi kod olib qayta urining.',503);
  }
}
