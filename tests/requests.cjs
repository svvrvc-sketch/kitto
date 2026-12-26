// Run with @electric-sql/pglite installed in NODE_PATH. Never connects to production.
const { PGlite } = require("@electric-sql/pglite");
const assert = require("node:assert/strict");
const sql = (file) =>
  require("fs").readFileSync("supabase/migrations/" + file + ".sql", "utf8");
async function run() {
  const db = new PGlite();
  const exec = (s) => db.exec(s);
  const val = async (s) => Object.values((await db.query(s)).rows[0])[0];
  const as = (name) => exec("set test.uid='" + name + "'");
  await exec(`create role anon;create role authenticated;create schema auth;
 create function auth.uid() returns text language sql as $$select current_setting('test.uid')$$;
 grant usage on schema auth to authenticated;
 create table books(id text primary key,owner_id text,title text,status text default 'active',swap_term jsonb,loan_info jsonb);
 create table exchange_transactions(id text primary key,target_book_id text,initiator_book_id text,owner_id text,borrower_id text,status text);
 alter table exchange_transactions enable row level security;
 create policy baseline on exchange_transactions for all using(true);
 create table profiles(id text primary key,wishlist_books text[]);
 alter table profiles enable row level security;
 create policy old_profile on profiles for all using(true);
 grant all on profiles to authenticated;
 insert into profiles values ('owner','{}'),('buyer','{}');
 alter table profiles add column name text, add column city text, add column role text default 'user';
 insert into profiles(id,role) values('admin','admin');
 create table reader_blocks(reader text,target text);
 grant all on books,exchange_transactions to authenticated;
 insert into reader_blocks values('owner','blocked');
 insert into books select kind,'owner',kind,'active',jsonb_build_object('type',kind,'priceUZS',1000,'durationPreset','1_week') from unnest(array['sale','gift','temporary','rent','permanent'])kind;
 insert into books values('offer','buyer','offer','active','{"type":"permanent"}');`);
  const base = sql("202612240003_readers");
  await exec(
    base.slice(
      base.indexOf("create function public.kitto_blocked"),
      base.indexOf("grant execute on function public.kitto_popular"),
    ) + base.slice(base.indexOf("create policy reader_exchange_insert")),
  );
  await exec(sql("202612250001_book_requests"));
  await exec(sql("202612250003_reader_hub"));
  await exec("set role authenticated");
  const act = (id, a) =>
    exec("select change_request('" + id + "','" + a + "')");
  const req = (k, sum, d = 3) =>
    val("select request_book('" + k + "','" + k + "'," + d + "," + sum + ")");
  for (const u of ["owner", "blocked"]) {
    await as(u);
    await assert.rejects(req("sale", 1000));
  }
  await as("buyer");
  await exec("update profiles set wishlist_books=array['Ufq']");
  assert.equal(
    await val(
      "select count(*)::int from profiles where 'Ufq'=any(wishlist_books)",
    ),
    1,
  );
  assert.equal(
    await val(
      "select cardinality(wishlist_books) from profiles where id='owner'",
    ),
    0,
  );
  console.log("wishlist isolation PASS");
  await assert.rejects(req("sale", 5));
  await assert.rejects(req("rent", 0, 0));
  await assert.rejects(
    exec("update books set status='swapped' where id='sale'"),
  );
  await assert.rejects(
    exec(
      "insert into exchange_transactions values('x','sale','offer','owner','buyer','pending')",
    ),
  );
  for (const [k, sum] of [
    ["rent", 3000],
    ["sale", 1000],
    ["gift", 0],
    ["temporary", 0],
  ]) {
    await as("buyer");
    const token = await req(k, sum);
    await assert.rejects(req(k, sum));
    await assert.rejects(act(token, "accept"));
    await as("other");
    assert.equal(
      await val(
        "select count(*)::int from book_requests where id='" + token + "'",
      ),
      0,
    );
    await assert.rejects(act(token, "cancel"));
    const second = await req(k, sum);
    await as("owner");
    await assert.rejects(exec("delete from books where id='" + k + "'"));
    await act(token, "accept");
    await assert.rejects(act(second, "accept"));
    await assert.rejects(act(token, "receive"));
    await as("buyer");
    await act(token, "receive");
    if (["rent", "temporary"].includes(k)) {
      assert.equal(
        await val(
          "select loan_info->>'lentToUserId' from books where id='" + k + "'",
        ),
        "buyer",
      );
      assert.equal(
        await val(
          "select (loan_info->>'dueAt')::timestamptz=due_at from books join book_requests on books.id=book where book_requests.id='" +
            token +
            "'",
        ),
        true,
      );
      assert.equal(
        await val(
          "select days from book_requests where due_at is not null and id='" +
            token +
            "'",
        ),
        k === "rent" ? 3 : 7,
      );
      await assert.rejects(act(token, "return"));
      await as("owner");
      await act(token, "return");
      assert.equal(
        await val("select status from books where id='" + k + "'"),
        "active",
      );
    } else
      assert.equal(
        await val("select status from books where id='" + k + "'"),
        "swapped",
      );
    console.log(k, "PASS");
  }
  await as("buyer");
  const t = await req("rent", 3000);
  await act(t, "cancel");
  const t2 = await req("rent", 3000);
  await as("owner");
  await act(t2, "accept");
  await act(t2, "cancel");
  await as("buyer");
  await exec(
    "insert into exchange_transactions values('e','permanent','offer','owner','buyer','pending')",
  );
  await as("owner");
  await exec("update exchange_transactions set status='accepted' where id='e'");
  assert.equal(
    await val(
      "select count(*)::int from books where id in ('offer','permanent') and status='swapped'",
    ),
    2,
  );
  console.log("barter + cancellation PASS");
  await as("buyer");
  await exec("insert into reader_follows(target) values('owner')");
  await assert.rejects(
    exec("insert into reader_follows(target) values('buyer')"),
  );
  await as("owner");
  await exec(
    `insert into books select k,'owner',k,'active','{"type":"sale","priceUZS":4000}'::jsonb from unnest(array['Ufq','Ziyo']) k`,
  );
  await assert.rejects(exec("insert into reader_cart(book) values('Ufq')"));
  await as("buyer");
  assert.equal(
    await val(
      "select count(*)::int from reader_activity where kind in ('wish','follow')",
    ),
    2,
  );
  await exec("insert into reader_cart(book) values('Ufq'),('Ziyo')");
  await assert.rejects(exec(`select checkout_books('{"Ufq":4000,"Ziyo":2}')`));
  assert.equal(await val("select count(*)::int from reader_cart"), 2);
  await as("other");
  assert.equal(await val("select count(*)::int from reader_cart"), 0);
  await as("buyer");
  assert.equal(
    await val(`select checkout_books('{"Ufq":4000,"Ziyo":4000}')`),
    2,
  );
  assert.equal(await val("select count(*)::int from reader_cart"), 0);
  await as("owner");
  assert.equal(
    await val(
      "select count(*)::int from reader_activity where book in ('Ufq','Ziyo') and kind='pending'",
    ),
    2,
  );
  console.log("PASS notifications, subscriptions and atomic checkout");
  await exec("update profiles set role='admin' where id='owner'");
  await assert.rejects(exec("select * from kitto_directory()"));
  await as("admin");
  assert.equal(await val("select count(*)::int from kitto_directory()"), 3);
  console.log("PASS directory permissions");
  await db.close();
}
run().catch((e) => {
  console.error(e.message, e.detail, e.where);
  process.exitCode = 1;
});
