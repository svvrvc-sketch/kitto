// Offline test. Run with tsx and @electric-sql/pglite installed in the test environment.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const {PGlite}=createRequire(import.meta.url)('@electric-sql/pglite');
const db=new PGlite();
await db.exec('create role anon;create role authenticated;create role service_role bypassrls;');
await db.exec(readFileSync('supabase/migrations/202612240001_telegram_login.sql','utf8'));
await db.exec('set role service_role');
const query=async(sql,...args)=>(await db.query(sql,args)).rows;
const begin=async()=> (await query("select public.kitto_begin_login(7,'Reader',null,'sample') as ok"))[0].ok;
const take=async(code)=>query("select * from public.kitto_consume_code('sample',$1)",code);
const issue=()=>db.exec("update public.kitto_telegram_login set digest='ok',phone='+998900000000',sent_at=now()");
assert(await begin());
await issue();
assert.equal(await begin(),false);
for(let i=0;i<5;i++) assert.equal((await take('bad')).length,0);
assert.equal((await take('ok')).length,0);
await db.exec("update public.kitto_telegram_login set sent_at=null");
assert(await begin());
await issue();
await db.exec("update public.kitto_telegram_login set expires_at=now()-interval '1 minute'");
assert.equal((await take('ok')).length,0);
await db.exec("update public.kitto_telegram_login set expires_at=now()+interval '1 minute'");
assert.equal((await Promise.all([take('ok'),take('ok')])).flat().length,1);
await db.exec('set role anon');
await assert.rejects(query('select * from public.kitto_telegram_login'));
await assert.rejects(take('ok'));
await db.exec('set role service_role');
console.log('PASS cooldown, expiry, five attempts, one-time use, restricted database access');

Object.assign(process.env,{NEXT_PUBLIC_SUPABASE_URL:'https://unit.invalid',NEXT_PUBLIC_SUPABASE_ANON_KEY:'local-only-anon-placeholder',
 SUPABASE_SERVICE_ROLE_KEY:'local-only-service-placeholder',TELEGRAM_BOT_TOKEN:'local-test',TELEGRAM_WEBHOOK_SECRET:'x'.repeat(48)});
const {NextRequest}=createRequire(import.meta.url)('next/server');
const {POST:start}=await import('../src/app/api/auth/send-telegram-code/route.ts');
const {POST:verify}=await import('../src/app/api/auth/verify-telegram-code/route.ts');
const {POST:hook}=await import('../src/app/api/telegram-webhook/route.ts');
const replies=[];
let account;
global.fetch=async (url,init)=>{
 const path=new URL(url).pathname;
 const body=init.body?JSON.parse(init.body):{};
 if(path.endsWith('/sendMessage')||path.endsWith('/answerCallbackQuery')||path.endsWith('/editMessageText')) {replies.push(body);return Response.json({ok:true});}
 if(path.endsWith('/kitto_begin_login')) {
  const rows=await query('select public.kitto_begin_login($1,$2,$3,$4) ok',body.p_id,body.p_name,body.p_username,body.p_challenge);
  return Response.json(rows[0].ok);
 }
 if(path.endsWith('/kitto_consume_code')) return Response.json(await query('select * from public.kitto_consume_code($1,$2)',body.p_challenge,body.p_digest));
 if(path.endsWith('/kitto_telegram_login')) {
  if(init.method==='PATCH')return Response.json(await query('update public.kitto_telegram_login set phone=$1,digest=$2,sent_at=now() where telegram_id=12 returning telegram_id',body.phone,body.digest));
  return Response.json(await query('select * from public.kitto_telegram_login where telegram_id=12'));
 }
 if(path.includes('/admin/users/') && init.method==='GET')return account?Response.json(account):Response.json({message:'Not found'},{status:404});
 if(path.endsWith('/admin/users')) {account=body;return Response.json(body);}
 if(path.endsWith('/admin/generate_link'))return Response.json({...account,hashed_token:'test-only'});
 throw Error('Unexpected request '+path);
};
const req=(data,headers={})=>new NextRequest('https://example.invalid/api/auth/',{method:'POST',headers:{'x-kitto-login':'1',...headers},body:JSON.stringify(data)});
const res=await start(req({}));
const cookie=res.headers.get('set-cookie').split(';')[0];
const payload=new URL((await res.json()).link).searchParams.get('start');
const message={chat:{id:12,type:'private'},from:{id:12,first_name:'Sample'}};
const update=async(fields)=>assert.equal((await hook(req({message:{...message,...fields}},{'x-telegram-bot-api-secret-token':process.env.TELEGRAM_WEBHOOK_SECRET}))).status,200);
assert.equal((await hook(req({message}))).status,403);
await update({text:'/start '+payload});
assert(replies.at(-1).reply_markup.keyboard[0][0].request_contact);
await update({contact:{user_id:88,phone_number:'998900000000'}});
assert(!replies.at(-1).text.includes('<code>'));
await update({contact:{user_id:12,phone_number:'998900000000'}});
const code=replies.at(-1).text.match(/<code>(\d{6})/)[1];
assert.equal((await verify(req({code},{cookie:'kitto_login=other'}))).status,400);
const login=await verify(req({code},{cookie}));
assert.equal(login.status,200);
assert.equal(account.app_metadata.kitto_phone,'+998900000000');
assert.equal((await verify(req({code},{cookie}))).status,400);
await db.exec("update public.kitto_telegram_login set sent_at=null where telegram_id=12");
await update({text:'/start '+payload});
assert(replies.at(-1).text.includes('<code>'));
console.log('PASS website → Telegram own contact → OTP → Auth adapter, browser binding and repeat Start');
await db.close();
await update({text:'/start'});
const startKeyboard=[[{text:'Kitto’ni ochish',web_app:{url:'https://kitto-fakv.vercel.app/'}}],[{text:'Support',url:'https://t.me/kitto_admin'}]];
assert.deepEqual(replies.at(-1).reply_markup.inline_keyboard,startKeyboard);
await update({text:'/start app'});
assert.deepEqual(replies.at(-1).reply_markup.inline_keyboard,startKeyboard);
await update({text:'Ufq & <test>'});
assert(replies.at(-1).text.includes('&amp; &lt;test&gt;'));
assert.equal(new URL(replies.at(-1).reply_markup.inline_keyboard[0][0].web_app.url).searchParams.get('q'),'Ufq & <test>');
await update({text:'123456'});
assert(!JSON.stringify(replies.at(-1)).includes('123456'));
await update({text:'/stats',from:{id:12,username:'svrvc'}});
assert(replies.at(-1).text.includes('faqat administrator'));
const size=replies.length;
await update({text:'/stats',chat:{type:'group',id:-45}});
assert.equal(replies.length,size);
const call = data => hook(req({callback_query:{id:'test',from:message.from,message:{...message,message_id:42},data}},{'x-telegram-bot-api-secret-token':process.env.TELEGRAM_WEBHOOK_SECRET}));
for(const name of ['catalog','help','support','start']) {
 assert.equal((await call('menu:'+name)).status,200);
 assert.equal(replies.at(-2).callback_query_id,'test');
 assert.equal(replies.at(-1).message_id,42);
 if(name==='start') assert.deepEqual(replies.at(-1).reply_markup.inline_keyboard,startKeyboard);
}
for(const name of ['add','saved','messages','profile','activity','site']) {
 await update({text:'/'+name});
 assert(replies.at(-1).reply_markup.inline_keyboard[0][0].web_app.url.startsWith('https://kitto-fakv.vercel.app/'));
}
console.log('PASS menus, mini app routes, callback edits, search, OTP privacy and admin boundary');

// Exercise production-only registration without contacting Telegram.
const {ensureTelegramWebhook}=await import('../src/lib/telegram-webhook-setup.ts');
process.env.VERCEL_ENV='production';
let endpoint='https://other.invalid/webhook';
let registrations=0,commands=[],button={type:"default"};
global.fetch=async(url,init)=>{
 const method=new URL(url).pathname.split('/').pop();
 if(method==='getMe')return Response.json({ok:true,result:{username:'kittouzbot'}});
 if(method==='getWebhookInfo')return Response.json({ok:true,result:{url:endpoint,allowed_updates:['message','callback_query']}});
 if(method==='getMyCommands') return Response.json({ok:true,result:commands});
 if(method==='getChatMenuButton') return Response.json({ok:true,result:button});
 if(method==='setMyCommands'){commands=JSON.parse(init.body).commands;return Response.json({ok:true});}
 if(method==='setChatMenuButton'){button=JSON.parse(init.body).menu_button;return Response.json({ok:true});}
 assert.equal(method,'setWebhook');
 const payload=JSON.parse(init.body);
 assert.equal(payload.secret_token,process.env.TELEGRAM_WEBHOOK_SECRET);
 assert.equal(payload.drop_pending_updates,false);
 registrations++;
 endpoint=payload.url;
 return Response.json({ok:true,result:true});
};
const prod=new Request('https://kitto-fakv.vercel.app/api/auth/send-telegram-code');
await ensureTelegramWebhook(new Request('https://preview.invalid'));
await assert.rejects(ensureTelegramWebhook(prod));
assert.equal(registrations,0);
endpoint='';
await Promise.all([ensureTelegramWebhook(prod),ensureTelegramWebhook(prod)]);
assert.equal(registrations,1);
assert.equal(commands.length,11);
assert.equal(button.type,'web_app');
assert.equal(button.web_app.url,'https://kitto-fakv.vercel.app/');
assert.equal(endpoint,'https://kitto-fakv.vercel.app/api/telegram-webhook?login=v1');
console.log('PASS production registration, existing-webhook protection, concurrent requests');
