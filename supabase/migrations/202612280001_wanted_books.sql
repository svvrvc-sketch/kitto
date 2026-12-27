-- Explicit opt-in only. Never import personal bookmarks or profile wishlists.
create function public.wanted_key(value text) returns text
language sql immutable strict set search_path='' as $$
 select regexp_replace(lower(value), '[[:space:]‘’ʻʼ`'']+', '', 'g')
$$;

create table public.wanted_books (
 id uuid primary key default gen_random_uuid(),
 reader uuid not null default auth.uid() references auth.users(id) on delete cascade,
 title text not null check (length(title) between 1 and 120 and public.wanted_key(title)<>''),
 author text not null default '' check (length(author)<=90),
 created_at timestamptz not null default now()
);
create unique index wanted_unique on public.wanted_books
 (public.wanted_key(title),public.wanted_key(author),reader);
create index wanted_recent on public.wanted_books(created_at desc,id);
create index wanted_owner on public.wanted_books(reader);
alter table public.wanted_books enable row level security;
revoke all on public.wanted_books from public,anon,authenticated;
grant select,delete,insert(title,author) on public.wanted_books to authenticated;
create policy wanted_owner on public.wanted_books for all to authenticated
 using(reader=(select auth.uid())) with check(reader=(select auth.uid()));

-- Public board only returns book details; keep account identifiers private.
create function public.wanted_board(search_text text default '', mine_only boolean default false, start_at integer default 0)
returns table(id uuid,title text,author text,created_at timestamptz,mine boolean)
language sql stable security definer set search_path='' as $$
 select w.id,w.title,w.author,w.created_at,coalesce(w.reader=auth.uid(),false)
 from public.wanted_books w
 where (not mine_only or w.reader=auth.uid())
 and (auth.uid() is null or w.reader::text not in (select public.kitto_blocked()))
 and strpos(public.wanted_key(w.title||' '||w.author),public.wanted_key(left(search_text,200)))>0
 order by w.created_at desc,w.id limit 21 offset greatest(0,start_at)
$$;
revoke all on function public.wanted_board(text,boolean,integer) from public;
grant execute on function public.wanted_board(text,boolean,integer) to anon,authenticated;

-- Run after new_reader_listing. Reuse the existing activity -> Telegram queue.
create function public.wanted_match() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.status is distinct from 'active' or auth.uid() is null or new.owner_id is distinct from auth.uid()::text then return new; end if;
 insert into public.reader_activity(reader,actor,kind,book,title)
 select distinct w.reader::text,new.owner_id,'wish',new.id,new.title
 from public.wanted_books w
 where public.wanted_key(w.title)=public.wanted_key(new.title)
 and (public.wanted_key(w.author)='' or public.wanted_key(w.author)=public.wanted_key(new.author))
 and w.reader<>auth.uid() and w.reader::text not in (select public.kitto_blocked())
 and not exists(select from public.reader_activity a where a.reader=w.reader::text and a.book=new.id and a.kind in ('wish','follow'));
 return new;
end $$;
revoke all on function public.wanted_match() from public,anon,authenticated;
create trigger wanted_new_listing after insert on public.books for each row execute function public.wanted_match();
