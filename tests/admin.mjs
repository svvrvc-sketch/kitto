// Offline checks for the privileged snapshot and moderation transaction.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {PGlite}=createRequire(import.meta.url)('@electric-sql/pglite');
const db=new PGlite();
await db.exec(`
create role anon;create role authenticated;create role service_role;
create schema auth;
create table auth.users(id uuid, created_at timestamptz,last_sign_in_at timestamptz,confirmed_at timestamptz,deleted_at timestamptz,is_anonymous boolean);
insert into auth.users values(gen_random_uuid(),now(),now(),now(),null,false);
create table profiles(id text,name text,city text);
create table books(id text,title text,author text,owner_name text,city text,status text,created_at timestamptz);
create table book_requests(id text,title text,reader_id text,owner_id text,book text,state text,created_at timestamptz);
create table wanted_books(id text,title text,author text,region text,kind text,created_at timestamptz);
create table regional_votes(votes_count int);
insert into books(id,title,status) values('x','Sample','active');
insert into book_requests(book,state) values('x','pending');
`);
await db.exec(readFileSync('supabase/migrations/202612300001_admin_console.sql','utf8'));
const run=async sql=>(await db.query(sql)).rows[0].result;
const snapshot='select public.kitto_admin_snapshot() result';
const act=(state,action)=>run("select public.kitto_admin_moderate(gen_random_uuid(),'x','"+state+"','"+action+"') result");
for(const role of ['anon','authenticated']){
 await db.exec('set role '+role);
 await assert.rejects(run(snapshot),/permission denied/);
 await assert.rejects(act('active','delete'),/permission denied/);
}
await db.exec('set role service_role');
assert.equal((await run(snapshot)).users,1);
assert.equal(await act('active','delete'),false);
await db.exec("reset role;update book_requests set state='cancelled';set role service_role");
assert.equal(await act('active','close'),true);
assert.equal(await act('active','delete'),false);
assert.equal(await act('swapped','restore'),true);
assert.equal(await act('active','delete'),true);
assert.equal((await run(snapshot)).history.length,3);
await db.close();
console.log('PASS admin roles, request locks, stale actions and history');
