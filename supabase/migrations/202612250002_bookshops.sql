create table public.bookshops (
 owner_id text primary key default auth.uid()::text references public.profiles(id) on delete cascade,
 name text not null check (char_length(btrim(name)) between 3 and 60),
 city text not null check (char_length(btrim(city)) between 2 and 80),
 description text not null default '' check (char_length(description)<=400),
 published boolean not null default true,
 created_at timestamptz not null default now()
);
create unique index bookshop_name on public.bookshops (lower(btrim(name)));
alter table public.bookshops enable row level security;
revoke all on public.bookshops from public,anon,authenticated;
grant select on public.bookshops to anon,authenticated;
grant insert(name,city,description,published),update(name,city,description,published) on public.bookshops to authenticated;
create policy public_shop on public.bookshops for select using(published or owner_id=(select auth.uid())::text);
create policy create_shop on public.bookshops for insert to authenticated with check(owner_id=(select auth.uid())::text);
create policy edit_shop on public.bookshops for update to authenticated using(owner_id=(select auth.uid())::text) with check(owner_id=(select auth.uid())::text);
create index bookshop_stock on public.books(owner_id,status) where swap_term->>'type'='sale';
