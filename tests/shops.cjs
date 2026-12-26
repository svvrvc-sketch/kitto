// Run with @electric-sql/pglite installed in NODE_PATH.
const {PGlite}=require('@electric-sql/pglite')
const assert=require('node:assert/strict')
async function test(){
const db=new PGlite()
const exec=s=>db.exec(s)
const rows=async()=> (await db.query('select name from bookshops')).rows
await exec(`create role anon;create role authenticated;create schema auth;
create function auth.uid() returns text language sql as $$select current_setting('test.uid',true)$$;
grant usage on schema auth to authenticated,anon;
create table profiles(id text primary key);
insert into profiles values ('seller'),('other');
create table books(owner_id text,status text,swap_term jsonb);`)
await exec(require('fs').readFileSync('supabase/migrations/202612250002_bookshops.sql','utf8'))
await exec("set role authenticated;set test.uid='seller'")
const insert="insert into bookshops(name,city) values('Ziyo','Toshkent') returning *"
await exec(insert)
await exec("reset role")
await exec(require('fs').readFileSync('supabase/migrations/202612250004_shop_filters.sql','utf8'))
await exec("set role authenticated")
await exec("update bookshops set region='Toshkent shahri',genres=array['Tarix'],delivery=array['Olib ketish'],format='Onlayn',hours='09:00–18:00'")
await assert.rejects(exec("update bookshops set delivery=array['unknown']"))
assert.equal((await db.query('select format from bookshops')).rows[0].format,'Onlayn')
await assert.rejects(exec("insert into bookshops(name,city) values('Second','Toshkent')"))
await exec("set test.uid='other'")
await assert.rejects(exec(insert))
await assert.rejects(exec("insert into bookshops(owner_id,name,city) values('seller','Fake','City')"))
await exec("update bookshops set name='Other'")
assert.deepEqual(await rows(),[{name:'Ziyo'}])
await exec("set test.uid='seller';update bookshops set published=false")
assert.equal((await rows()).length,1)
await exec("set role anon;set test.uid=''")
assert.equal((await rows()).length,0)
await assert.rejects(exec(insert))
await exec("set role authenticated;set test.uid='seller';update bookshops set published=true;set role anon;set test.uid=''")
assert.equal((await rows()).length,1)
console.log('PASS shop creation, ownership, visibility and uniqueness')
await db.close()
}
test().catch(e=>{console.error(e.message);process.exitCode=1})
