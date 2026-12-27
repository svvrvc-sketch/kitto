import assert from 'node:assert/strict';
Object.assign(process.env, {
  NEXT_PUBLIC_SUPABASE_URL:'https://unit.invalid',
  NEXT_PUBLIC_SUPABASE_ANON_KEY:'local-only-anon-placeholder',
  SUPABASE_SERVICE_ROLE_KEY:'local-only-service-placeholder',
  TELEGRAM_BOT_TOKEN:'local-test', TELEGRAM_WEBHOOK_SECRET:'x'.repeat(48),
});
const {deliver}=await import('../src/lib/notices.ts');
const kinds=['wish','follow','pending','reserved','reading','returned','completed','declined','cancelled','accepted','swap_declined','swap_completed','chat','manual','due'];
const sent=[],marked=[];
global.fetch=async (url,init)=>{
  const path=new URL(url).pathname;
  if(path.endsWith('/kitto_claim'))return Response.json(kinds.map((kind,notice)=>({kind,notice,ref:kind,chat_id:'42'})));
  if(path.endsWith('/books'))return Response.json([{title:'Test',status:'active'}]);
  if(path.endsWith('/sendMessage')){
    const payload=JSON.parse(init.body);
    assert.equal(payload.chat_id,'42');
    assert(payload.text);
    const dest=payload.reply_markup.inline_keyboard[0][0].web_app.url;
    sent.push(dest);
    return Response.json({ok:!dest.endsWith('/due')});
  }
  if(path.endsWith('/reader_notices')){
    marked.push(new URL(url).searchParams.get('id'));
    return new Response(null,{status:204});
  }
  throw Error('Unexpected request');
};
assert.deepEqual(await deliver('actor'),{count:kinds.length,failed:1});
assert.equal(sent.length,kinds.length);
assert.equal(marked.length,kinds.length-1);
assert(!marked.includes('eq.14'));
assert.equal(sent.filter(url=>url.endsWith('/activity#requests')).length,7);
assert.equal(sent.filter(url=>url.includes('/messages?thread=')).length,4);
assert.equal(sent.filter(url=>url.includes('/book/')).length,4);
console.log('PASS 15 notification types, correct destinations and failed delivery remains pending');
