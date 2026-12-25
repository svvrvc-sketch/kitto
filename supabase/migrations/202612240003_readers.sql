create table public.reader_saves (
 reader text default auth.uid()::text not null, book text references public.books(id) on delete cascade,
 primary key(reader,book)
);
create table public.reader_blocks (
 reader text default auth.uid()::text not null, target text not null, check(reader<>target), primary key(reader,target)
);
create table public.reader_reports (
 reader text default auth.uid()::text not null, target text not null, check(reader<>target),
 reason text not null check(length(trim(reason)) between 3 and 500), created_at timestamptz default now(), primary key(reader,target)
);
create table public.reader_reviews (
 reader text default auth.uid()::text not null, target text not null, check(reader<>target),
 exchange_id text not null, stars int not null check(stars between 1 and 5),
 body text not null check(length(body)<=500),created_at timestamptz default now(),primary key(reader,exchange_id)
);
create index reader_reviews_target on public.reader_reviews(target);
alter table public.reader_saves enable row level security;
alter table public.reader_blocks enable row level security;
alter table public.reader_reports enable row level security;
alter table public.reader_reviews enable row level security;
revoke all on public.reader_reviews,public.reader_saves,public.reader_blocks,public.reader_reports from public,anon,authenticated;
grant select,insert,delete on public.reader_saves,public.reader_blocks to authenticated;
grant insert on public.reader_reports,public.reader_reviews to authenticated;
grant select on public.reader_reviews to authenticated;
grant all on public.reader_reports,public.reader_reviews,public.reader_saves,public.reader_blocks to service_role;
create policy own_saves on public.reader_saves for all using(reader=auth.uid()::text) with check(reader=auth.uid()::text);
create policy own_blocks on public.reader_blocks for all using(reader=auth.uid()::text) with check(reader=auth.uid()::text);
create policy own_reports on public.reader_reports for insert with check(reader=auth.uid()::text);
create policy see_reviews on public.reader_reviews for select using(true);
create policy review_partners on public.reader_reviews for insert with check(reader=auth.uid()::text and exists(
 select from public.exchange_transactions e where e.id=exchange_id and e.status='completed'
 and ((e.owner_id=reader and e.borrower_id=target) or (e.owner_id=target and e.borrower_id=reader))
));
create function public.kitto_popular() returns table(book text,total bigint)
language sql stable security definer set search_path='' as $$
 select book,count(*) from public.reader_saves group by book
$$;
create function public.kitto_verified(account text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from auth.users where id::text=account and raw_app_meta_data->>'kitto_telegram' is not null and raw_app_meta_data->>'kitto_phone' is not null)
$$;
create function public.kitto_blocked() returns setof text language sql stable security definer set search_path='' as $$
 select target from public.reader_blocks where reader=auth.uid()::text
 union select reader from public.reader_blocks where target=auth.uid()::text
$$;
revoke all on function public.kitto_blocked() from public;
grant execute on function public.kitto_blocked() to authenticated;
grant execute on function public.kitto_popular(),public.kitto_verified(text) to anon,authenticated;
create function public.kitto_chat_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from public.reader_blocks where (reader=new.owner_id and target=new.initiator_id) or (target=new.owner_id and reader=new.initiator_id)) then
   raise exception 'Conversation unavailable';
 end if;
 return new;
end;
$$;
create trigger kitto_check_chat before insert or update on public.chats for each row execute function public.kitto_chat_guard();
-- Limit writes even where older permissive policies are still installed.
create policy reader_exchange_insert on public.exchange_transactions as restrictive for insert to anon,authenticated
with check(borrower_id=auth.uid()::text and status='pending' and owner_id<>borrower_id
 and exists(select from public.books b where b.id=target_book_id and b.owner_id=exchange_transactions.owner_id and b.status='active')
 and exists(select from public.books b where b.id=initiator_book_id and b.owner_id=borrower_id and b.status='active')
 and owner_id not in (select public.kitto_blocked()));
create policy reader_exchange_update on public.exchange_transactions as restrictive for update to anon,authenticated
using(auth.uid()::text in (owner_id,borrower_id)) with check(auth.uid()::text in (owner_id,borrower_id));
create policy reader_exchange_delete on public.exchange_transactions as restrictive for delete to anon,authenticated using(false);
create function public.kitto_exchange_guard() returns trigger language plpgsql set search_path='' as $$
begin
 if (old.id,old.owner_id,old.borrower_id,old.initiator_book_id,old.target_book_id)
    is distinct from (new.id,new.owner_id,new.borrower_id,new.initiator_book_id,new.target_book_id) then
   raise exception 'Exchange identity is immutable';
 end if;
 if new.status<>old.status and current_user in ('anon','authenticated') and not (
   (old.status='pending' and new.status in ('accepted','declined') and auth.uid()::text=old.owner_id)
   or (old.status='accepted' and new.status='completed')
   or (old.status='pending' and new.status='cancelled' and auth.uid()::text=old.borrower_id)
 ) then raise exception 'Invalid exchange change'; end if;
 return new;
end;
$$;
create trigger kitto_exchange_transition before update on public.exchange_transactions for each row execute function public.kitto_exchange_guard();
