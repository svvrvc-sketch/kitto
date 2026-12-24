import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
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
    const admin=db.auth.admin;
    const metadata={kitto_telegram:String(login.telegram_id),kitto_phone:login.phone,kitto_username:login.username};
    const found=await admin.getUserById(login.account);
    if (found.error && found.error.status!==404) throw found.error;
    if (found.data.user && found.data.user.app_metadata.kitto_telegram!==metadata.kitto_telegram)
      throw Error('Account mismatch');
    // Never merge on a self-reported profile phone number or Telegram username.
    const result=found.data.user
      ? await admin.updateUserById(login.account,{app_metadata:metadata})
      : await admin.createUser({
          id:login.account,email:randomUUID()+'@telegram.kitto.invalid',email_confirm:true,
          app_metadata:metadata,user_metadata:{full_name:login.name}
        });
    const user=result.data.user;
    if (result.error || user?.id!==login.account || !user?.email) throw Error('Account unavailable');
    const link=await admin.generateLink({type:'magiclink',email:user.email});
    if (link.error || link.data.user.id!==login.account) throw Error('Login unavailable');
    const response=NextResponse.json({token_hash:link.data.properties.hashed_token},
      {headers:{'Cache-Control':'no-store'}});
    response.cookies.set(cookieName,'',{path:'/api/auth',maxAge:0});
    return response;
  } catch {
    return failure('Kirish xizmati vaqtincha ishlamayapti. Botdan yangi kod olib qayta urining.',503);
  }
}
