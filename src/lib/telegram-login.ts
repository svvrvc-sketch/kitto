import { miniApp } from './miniapp';
import { createHash, createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { getServiceSupabase, supabaseServiceRoleKey } from './supabase';
import { TELEGRAM_BOT_TOKEN } from './telegram-auth';

export const cookieName = 'kitto_login';
export const table = 'kitto_telegram_login';
const secret = process.env.TELEGRAM_WEBHOOK_SECRET || '';

export function loginDB() {
  const db = getServiceSupabase();
  if (!db || !supabaseServiceRoleKey || !TELEGRAM_BOT_TOKEN || secret.length < 32) throw Error('Login unavailable');
  return db;
}
export function authenticWebhook(value: string | null) {
  const a = Buffer.from(value || '');
  const b = Buffer.from(secret);
  return b.length >= 32 && a.length === b.length && timingSafeEqual(a,b);
}
export function challengeFor(nonce: string) {
  return createHash('sha256').update(nonce).digest('base64url');
}
export function codeDigest(id: string, code: string) {
  return createHmac('sha256',secret).update(id + ':' + code).digest('hex');
}

interface BotMessage {
  text?: string;
  chat: {type:string; id:number};
  from?: {id:number; first_name?:string; username?:string};
  contact?: {user_id?:number; phone_number?:string};
}
type Reply = (id:number,text:string,keyboard?:object)=>Promise<void>;

export async function telegramLogin(message:BotMessage, send:Reply) {
  const start = message.text?.trim().match(/^\/start(?:@kittouzbot)? login_([\w-]{43})$/);
  const contact = message.contact;
  if (!start && !contact) return false;
  const user = message.from;
  if (!user || message.chat.type !== 'private' || user.id !== message.chat.id) return true;
  const id = user.id;
  const db = loginDB();
  if (start) {
    const {data:started,error} = await db.rpc('kitto_begin_login',{
      p_id:id,p_name:user.first_name || 'Kitobxon',p_username:user.username || null,p_challenge:start[1]
    });
    if (error) throw Error('Login start failed');
    if (!started) {
      await send(id,'Oxirgi kod hali amal qilishi mumkin. Yangi kod uchun 30 soniya kuting.');
      return true;
    }
  }
  const {data:row,error} = await db.from(table).select('challenge,phone,expires_at,sent_at')
    .eq('telegram_id',id).maybeSingle();
  if (error) throw Error('Login lookup failed');
  if (!row?.challenge || Date.parse(row.expires_at)<=Date.now()) {
    await send(id,'Kirish so‘rovi topilmadi yoki muddati tugadi. Kitto’da «Kirish»ni tanlang va bot havolasini qayta oching.',{inline_keyboard:[[miniApp]]});
    return true;
  }
  let phone = row.phone;
  if (contact && !phone) {
    const digits = contact.phone_number?.replace(/^\+/,'');
    if (contact.user_id!==id || !digits || !/^[1-9]\d{7,14}$/.test(digits)) {
      await send(id,'Faqat o‘zingizning raqamingizni pastdagi tugma bilan ulashing.');
      return true;
    }
    phone='+'+digits;
  }
  if (!phone) {
    await send(id,'Kitto hisobingiz uchun telefon raqamingizni tasdiqlang.',{
      keyboard:[[{text:'Raqamni ulashish',request_contact:true}]],resize_keyboard:true,one_time_keyboard:true
    });
    return true;
  }
  const code = String(randomInt(100000,1000000));
  const now = Date.now();
  const {data:sent,error:writeError} = await db.from(table).update({
    phone,digest:codeDigest(row.challenge,code),sent_at:new Date(now).toISOString(),
    attempts:0,expires_at:new Date(now+300000).toISOString()
  }).eq('telegram_id',id).eq('challenge',row.challenge)
    .or('sent_at.is.null,sent_at.lt.'+new Date(now-30000).toISOString()).select('telegram_id');
  if (writeError) throw Error('Login delivery failed');
  if (!sent?.length) {
    await send(id,'30 soniyadan so‘ng saytdagi bot havolasini yana oching.');
    return true;
  }
  await send(id,'Kitto kirish kodi: <code>'+code+'</code>\n5 daqiqa amal qiladi. Kodni faqat Kitto saytiga kiriting, hech kimga bermang.',{remove_keyboard:true});
  return true;
}
