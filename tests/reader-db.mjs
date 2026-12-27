// Run offline with @electric-sql/pglite installed in the test environment.
import { createRequire } from 'node:module';
const { PGlite } = createRequire(import.meta.url)('@electric-sql/pglite');
import fs from 'node:fs';
import assert from 'node:assert/strict';
const db = new PGlite();
const sql = async (s) => db.exec(s);
await sql(
  `create role anon;create role authenticated;create role service_role;create schema auth;grant usage on schema auth to authenticated;
create function auth.uid() returns text language sql stable as $$select current_setting('app.uid',true)$$;
create table auth.users(id text,raw_app_meta_data jsonb);
insert into auth.users values ('a','{"kitto_telegram":"123","kitto_phone":"+998900000000"}'),('b','{"kitto_telegram":"234","kitto_phone":"+998900000001"}');
` +
    fs
      .readFileSync('supabase/schema.sql', 'utf8')
      .match(/CREATE TABLE IF NOT EXISTS public.\w+ \([\s\S]*?\);/gi)
      .join('\n') +
    `
grant select on public.books to authenticated;grant all on public.exchange_transactions to authenticated;
alter table public.exchange_transactions enable row level security;
create policy legacy on public.exchange_transactions using(true) with check(true);
insert into profiles(id,name,contact,wishlist_books) values ('a','A','x',array['Test']),('b','B','x',array['Book']);
insert into books(id,title,author,category,condition,owner_id,owner_name,owner_contact) values ('1','Book','A','F','new','a','A','x'),('2','Test','B','F','new','b','B','x');`,
);
for (const f of ['202612240003_readers.sql', '202612240004_reader_notices.sql'])
  await sql(fs.readFileSync('supabase/migrations/' + f, 'utf8'));
await sql(
  "set role authenticated;set app.uid='b';insert into reader_saves(book) values('1');insert into exchange_transactions(id,owner_id,borrower_id,initiator_book_id,target_book_id) values('tx','a','b','2','1')",
);
await assert.rejects(sql("update exchange_transactions set status='accepted'"));
const review =
  "insert into reader_reviews(target,exchange_id,stars,body) values('a','tx',5,'Good')";
await assert.rejects(sql(review));
await sql(
  "set app.uid='a';update exchange_transactions set status='accepted';update exchange_transactions set status='completed';set app.uid='b';" +
    review,
);
await assert.rejects(sql(review));
await sql("insert into reader_blocks(target) values('a');set app.uid='a'");
assert.equal((await db.query('select * from reader_saves')).rows.length, 0);
assert.equal((await db.query('select * from kitto_popular()')).rows.length, 1);
assert.equal((await db.query('select * from kitto_blocked()')).rows.length, 1);
await sql('reset role');
await assert.rejects(
  sql(
    "insert into chats(id,owner_id,owner_name,initiator_id,initiator_name,book_id,book_title) values('chat','a','A','b','B','1','Book')",
  ),
  /Conversation unavailable/,
);
console.log('RLS and exchange PASS');
const hubSql=fs.readFileSync('supabase/migrations/202612250003_reader_hub.sql','utf8');
await sql(hubSql.split('-- Submit')[0]);
await sql(hubSql.slice(hubSql.indexOf('create function public.record_reader_event'),hubSql.indexOf('create trigger new_request_event')));
await sql(fs.readFileSync('supabase/migrations/202612270001_activity_notices.sql','utf8'));
await sql(`delete from reader_blocks;set app.uid='b';
insert into books(id,title,author,category,condition,owner_id,owner_name,owner_contact) values ('3','Test','B','F','new','b','B','x');
update books set swap_term='{"durationPreset":"1_week","type":"temporary"}';
insert into exchange_transactions(id,owner_id,borrower_id,initiator_book_id,target_book_id) values('tx2','a','b','2','1');
insert into chats(id,owner_id,owner_name,initiator_id,initiator_name,book_id,book_title,messages)
values('chat','a','A','b','B','1','Book','[{"id":"m","senderId":"b","proposal":{"proposal_id":"tx2","swap_agreement_type":"temporary","status":"pending"}}]');
update chats set messages=messages;`);
const batch = (await db.query("select * from kitto_claim('b')")).rows;
assert.equal(batch.length, 2);
const id = batch.find((n) => n.proposal === 'tx2').notice;
await sql('reset app.uid');
const accept = async (n) =>
  (await db.query('select kitto_bot_accept($1,$2) ok', [id, n])).rows[0].ok;
assert.equal(await accept('234'), false);
assert.equal(await accept('123'), true);
assert.equal(await accept('123'), false);
assert.equal(
  (await db.query("select * from books where loan_info->>'dueAt' is not null"))
    .rows.length,
  2,
);
await sql(
  "update books set loan_info=jsonb_set(loan_info,'{dueAt}',to_jsonb(now())) where status='temporarily_given';select kitto_due();select kitto_due()",
);
assert.equal(
  (await db.query("select * from kitto_claim(null) where kind='due'")).rows
    .length,
  2,
);
console.log('Bot PASS');
await sql(`set app.uid='b';
insert into reader_follows(reader,target) values('a','b');
insert into books(id,title,author,category,condition,owner_id,owner_name,owner_contact)
values ('4','New title','B','F','new','b','B','x'),('5','Test book','B','F','new','b','B','x');
insert into reader_activity(reader,actor,kind,book,title)
values ('a','b','pending','4','New title'),('a','b','cancelled','4','New title');
update exchange_transactions set status='completed' where id='tx2';`);
const events=(await db.query("select kind from kitto_claim('b') order by kind")).rows.map(r=>r.kind);
assert.deepEqual(events,['cancelled','follow','pending','swap_completed','wish']);
assert.equal((await db.query("select * from kitto_claim('b')")).rows.length,0);
console.log('PASS wishlist dedupe, followed listings, requests, exchange response and claim locking');
await db.close();
