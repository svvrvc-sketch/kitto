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
const {POST:browserLogin}=await import('../src/app/api/auth/browser-login/route.ts');
const {POST:miniLogin}=await import('../src/app/api/auth/mini-app/route.ts');
const {createHmac}=await import('node:crypto');
const {POST:start}=await import('../src/app/api/auth/send-telegram-code/route.ts');
const {POST:verify}=await import('../src/app/api/auth/verify-telegram-code/route.ts');
const {POST:hook}=await import('../src/app/api/telegram-webhook/route.ts');
const replies=[];
const {GET:adminAPI}=await import('../src/app/api/admin/route.ts');
let verifiedAdmin=false;
const adminChat=Number(process.env.TELEGRAM_ADMIN_CHAT_ID||'5111794979');
let account;
global.fetch=async (url,init)=>{
 const path=new URL(url).pathname;
 const body=init.body?JSON.parse(init.body):{};
 if(path.endsWith('/kitto_admin_snapshot'))return Response.json({users:30,members:[{title:'<sample>',status:'confirmed'}]});
 if(path.endsWith('/auth/v1/user'))return Response.json({id:'test',app_metadata:{kitto_telegram:String(verifiedAdmin?adminChat:12)}});
 if(path.endsWith('/profiles'))return Response.json([{role:'user'}]);
 if(path.endsWith('/sendMessage')||path.endsWith('/answerCallbackQuery')||path.endsWith('/editMessageText')) {replies.push(body);return Response.json({ok:true});}
 if(path.endsWith('/kitto_begin_login')) {
  const rows=await query('select public.kitto_begin_login($1,$2,$3,$4) ok',body.p_id,body.p_name,body.p_username,body.p_challenge);
  return Response.json(rows[0].ok);
 }
 if(path.endsWith('/kitto_consume_code')) return Response.json(await query('select * from public.kitto_consume_code($1,$2)',body.p_challenge,body.p_digest));
 if(path.endsWith('/kitto_telegram_login')) {
  if(init.method==='PATCH' && !body.phone && (body.digest||body.challenge?.startsWith('deny:'))){
   const params=new URL(url).searchParams;
   return Response.json(await query('update public.kitto_telegram_login set digest=$1,challenge=coalesce($2,challenge) where telegram_id=$3 and challenge=$4 and digest is null and phone is not null and expires_at>now() returning telegram_id',body.digest||null,body.challenge||null,params.get('telegram_id').slice(3),params.get('challenge').slice(3)));
  }
  if(init.method==='PATCH' && body.phone && Object.keys(body).length===1)
   return Response.json(await query('update public.kitto_telegram_login set phone=$1 where telegram_id=12 returning telegram_id',body.phone));
  if(init.method==='PATCH' && body.challenge===null){
   await query('update public.kitto_telegram_login set phone=$1,challenge=null,expires_at=null where telegram_id=12',body.phone);
   return new Response(null,{status:204});
  }
  if(init.method==='PATCH')return Response.json(await query('update public.kitto_telegram_login set phone=$1,digest=$2,sent_at=now() where telegram_id=12 returning telegram_id',body.phone,body.digest));
  if(new URL(url).searchParams.has('challenge')) return Response.json(await query('select * from public.kitto_telegram_login where telegram_id=12 and challenge is not null'));
  return Response.json(await query('select * from public.kitto_telegram_login where telegram_id=12'));
 }
 if(path.includes('/admin/users/') && init.method==='GET')return account?Response.json(account):Response.json({message:'Not found'},{status:404});
 if(path.includes('/admin/users/') && init.method==='PUT')return Response.json({...account,...body});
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
const signed=(age=0)=>{
 const values={auth_date:String(Math.floor(Date.now()/1000)-age),user:JSON.stringify({id:12,first_name:'Sample'})};
 const secret=createHmac('sha256','WebAppData').update('local-test').digest();
 const hash=createHmac('sha256',secret).update('auth_date='+values.auth_date+'\nuser='+values.user).digest('hex');
 return new URLSearchParams({...values,hash}).toString();
};
const initData=signed();
assert.deepEqual(await (await miniLogin(req({initData,verifyOnly:true}))).json(),{id:12});
assert.equal((await miniLogin(req({initData:initData.replace('Sample','Other')}))).status,401);
assert.equal((await miniLogin(req({initData:signed(600)}))).status,401);
assert.equal((await miniLogin(req({initData}))).status,200);
await db.exec('update public.kitto_telegram_login set phone=null,sent_at=null where telegram_id=12');
account=undefined;
assert.equal((await miniLogin(req({initData}))).status,202);
await update({contact:{user_id:13,phone_number:'998900000000'}});
assert.equal((await miniLogin(req({initData,poll:true}))).status,202);
const count=replies.length;
await update({contact:{user_id:12,phone_number:'998900000000'}});
assert.equal(replies.length,count);
const done=await miniLogin(req({initData,poll:true}));
assert.equal(done.status,200);
assert.equal((await done.json()).token_hash,'test-only');
console.log('PASS Mini App verified login, own contact, no code, stale and altered data');
await db.exec('update public.kitto_telegram_login set phone=null where telegram_id=12');
for(const allow of [false,true]){
 const webStart=await start(new NextRequest('https://example.invalid/api/auth/send-telegram-code?mode=browser',{method:'POST',headers:{'x-kitto-login':'1'}}));
 const webCookie=webStart.headers.get('set-cookie').split(';')[0];
 const {challenge,link,symbols}=await webStart.json();
 const poll=()=>browserLogin(req({challenge},{cookie:webCookie}));
 await update({text:'/start '+new URL(link).searchParams.get('start')});
 if(!allow) await update({contact:{user_id:12,phone_number:'998900000000'}});
 const prompt=replies.at(-1);
 assert.equal(symbols,undefined);
 assert(prompt.text.includes('o‘zingiz boshlagan'));
 assert(!prompt.text.includes('belgilar'));
 assert.equal((await poll()).status,202);
 const action=prompt.reply_markup.inline_keyboard[0][allow?0:1].callback_data;
 const answer=async id=>hook(req({callback_query:{id:'a',from:{id},message:{chat:{id,type:'private'},message_id:1},data:action}},{'x-telegram-bot-api-secret-token':process.env.TELEGRAM_WEBHOOK_SECRET}));
 await answer(33);
 assert.equal((await poll()).status,202);
 await answer(12);
 assert.equal((await browserLogin(req({challenge},{cookie:'kitto_browser=wrong'}))).status,410);
 assert.equal((await poll()).status,allow?200:403);
 if(allow) assert.equal((await poll()).status,202);
}
console.log('PASS browser confirmation, deny, wrong Telegram ID, wrong browser, single use');
await db.close();
await update({text:'/start'});
const startKeyboard=[[{text:'Kitto’ni ochish',web_app:{url:'https://kitto-fakv.vercel.app/'}}],[{text:'Support',url:'https://t.me/kitto_support'}]];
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
await update({text:'/admin'});
assert(replies.at(-1).text.includes('faqat administrator'));
await call('menu:members');
assert(replies.at(-1).text.includes('faqat administrator'));
await update({text:'/admin',from:{id:adminChat},chat:{id:adminChat,type:'private'}});
assert(replies.at(-1).text.includes('Hisoblar — 30'));
await update({text:'/members',from:{id:adminChat},chat:{id:adminChat,type:'private'}});
assert(replies.at(-1).text.includes('&lt;sample&gt;'));
assert.equal((await adminAPI(new Request('https://unit.invalid',{headers:{cookie:'kitto_user_role=admin'}}))).status,401);
const panelReq=new Request('https://unit.invalid',{headers:{authorization:'Bearer sample'}});
assert.equal((await adminAPI(panelReq)).status,403);
verifiedAdmin=true;
assert.equal((await (await adminAPI(panelReq)).json()).users,30);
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
