-- Only the two participants may read a request. All transitions run under book lock.
create table public.book_requests (
 id uuid primary key default gen_random_uuid(),
 book text not null, title text not null, owner_id text not null, reader_id text not null,
 kind text not null check(kind in ('rent','sale','gift','temporary')),
 state text not null default 'pending' check(state in ('pending','reserved','reading','returned','completed','declined','cancelled')),
 days int check(days between 1 and 365), total bigint not null,
 due_at timestamptz, created_at timestamptz not null default now(),
 check(owner_id<>reader_id)
);
create unique index one_application on public.book_requests(book,reader_id) where state in ('pending','reserved','reading');
create unique index one_reservation on public.book_requests(book) where state in ('reserved','reading');
create index incoming_books on public.book_requests(owner_id,created_at desc);
create index outgoing_books on public.book_requests(reader_id,created_at desc);
alter table public.book_requests enable row level security;
revoke all on public.book_requests from public, anon, authenticated;
grant select on public.book_requests to authenticated;
create policy participants on public.book_requests for select to authenticated
 using((select auth.uid())::text in (owner_id,reader_id));

create function public.request_book(item text, mode text, period int, quote bigint)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 me text := auth.uid()::text;
 b public.books%rowtype;
 amount bigint := 0;
 result uuid;
begin
 select * into strict b from public.books where id=item for update;
 if me is null or me=b.owner_id or b.status is distinct from 'active'
    or mode is distinct from b.swap_term->>'type' or mode not in ('rent','sale','gift','temporary')
    or b.owner_id in (select public.kitto_blocked()) then raise exception 'Unavailable'; end if;
 if mode='temporary' then
   period := case b.swap_term->>'durationPreset' when '1_week' then 7 when '1_month' then 30
             when 'until_finished' then null else 14 end;
 elsif mode='rent' then
   if period is null or period not between 1 and 365 then raise exception 'Invalid period'; end if;
 else period := null;
 end if;
 if mode in ('rent','sale') then
   if coalesce(b.swap_term->>'priceUZS','') !~ '^[1-9][0-9]{0,11}$' then raise exception 'Invalid price'; end if;
   amount := (b.swap_term->>'priceUZS')::bigint * coalesce(period,1);
 end if;
 if quote is distinct from amount then raise exception 'Price changed'; end if;
 insert into public.book_requests(book,title,owner_id,reader_id,kind,days,total)
 values(item,b.title,b.owner_id,me,mode,period,amount) returning id into result;
 return result;
end $$;

create function public.change_request(ticket uuid, action text)
returns void language plpgsql security definer set search_path='' as $$
declare
 me text := auth.uid()::text;
 b public.books%rowtype;
 r public.book_requests%rowtype;
 next_state text;
begin
 select * into strict b from public.books where id=(select book from public.book_requests
   where id=ticket and me in (owner_id,reader_id)) for update;
 select * into strict r from public.book_requests where id=ticket for update;
 if action='cancel' and ((r.state='pending' and me=r.reader_id) or r.state='reserved') then
   next_state := 'cancelled';
 elsif me=r.owner_id and r.state='pending' and action='decline' then
   next_state := 'declined';
 elsif me=r.owner_id and r.state='pending' and action='accept' and b.status='active'
   and b.owner_id=r.owner_id and b.swap_term->>'type'=r.kind
   and r.reader_id not in (select public.kitto_blocked())
   and (r.kind not in ('rent','sale') or (b.swap_term->>'priceUZS')::bigint * coalesce(r.days,1)=r.total) then
   next_state := 'reserved';
   update public.book_requests set state='declined' where book=b.id and id<>ticket and state='pending';
 elsif r.state='reserved' and action='receive' and me=r.reader_id and b.status='in_exchange' then
   next_state := case when r.kind in ('rent','temporary') then 'reading' else 'completed' end;
 elsif r.state='reading' and action='return' and me=r.owner_id then
   next_state := 'returned';
 else raise exception 'Invalid action'; end if;
 update public.book_requests set state=next_state,
   due_at=case when next_state='reading' then now()+r.days*interval '1 day' else due_at end where id=ticket;
 if next_state in ('reserved','reading','completed','returned') or r.state='reserved' then
   update public.books set loan_info=case when next_state='reading' then
      jsonb_build_object('lentToUserId',r.reader_id,'lentAt',now(),'dueAt',now()+r.days*interval '1 day') end,
      status=case next_state when 'reserved' then 'in_exchange'
    when 'reading' then 'temporarily_given' when 'completed' then 'swapped' else 'active' end where id=b.id;
 end if;
end $$;
revoke all on function public.request_book(text,text,int,bigint), public.change_request(uuid,text) from public,anon;
grant execute on function public.request_book(text,text,int,bigint), public.change_request(uuid,text) to authenticated;

-- Prevent bypass through direct book edits and the existing barter endpoint.
create function public.guard_listing() returns trigger language plpgsql set search_path='' as $$
begin
 if current_user in ('authenticated','anon') then
   if tg_op <> 'INSERT' then
     if auth.uid() is null or old.owner_id<>auth.uid()::text then raise exception 'Not owner'; end if;
     if (tg_op='DELETE' or (new.status,new.swap_term,new.id,new.loan_info) is distinct from (old.status,old.swap_term,old.id,old.loan_info))
       and exists(select from public.book_requests where book=old.id and state in ('pending','reserved','reading'))
       then raise exception 'Resolve requests first'; end if;
   end if;
   if tg_op <> 'DELETE' and (auth.uid() is null or new.owner_id<>auth.uid()::text) then raise exception 'Not owner'; end if;
 end if;
 if tg_op='DELETE' then return old; end if;
 if new.swap_term->>'type' in ('sale','rent') and coalesce(new.swap_term->>'priceUZS','') !~ '^[1-9][0-9]{0,11}$'
 then raise exception 'Invalid price'; end if;
 return new;
end $$;
create trigger protect_listing before insert or update or delete on public.books for each row execute function public.guard_listing();
create policy exchange_kinds on public.exchange_transactions as restrictive for insert to anon,authenticated
 with check(not exists(select from public.books where id in (target_book_id,initiator_book_id)
 and swap_term->>'type' in ('gift','sale','rent')));

alter table public.exchange_transactions add column agreement_type text check(agreement_type in ('permanent','temporary'));
-- Serialize barter with loans. A participant cannot update someone else's book directly.
create function public.apply_barter() returns trigger language plpgsql security definer set search_path='' as $$
declare n int; loan boolean;
begin
 if old.agreement_type is distinct from new.agreement_type then raise exception 'Agreement is immutable'; end if;
 if old.status='pending' and new.status='accepted' then
   perform id from public.books where id in (new.target_book_id,new.initiator_book_id) order by id for update;
   select count(*),bool_or(swap_term->>'type'='temporary') into n,loan from public.books
    where ((id=new.target_book_id and owner_id=new.owner_id) or (id=new.initiator_book_id and owner_id=new.borrower_id))
     and status='active' and swap_term->>'type' in ('permanent','temporary');
   if n<>2 or new.borrower_id in (select public.kitto_blocked()) then raise exception 'Unavailable'; end if;
   update public.book_requests set state='declined' where book in (new.target_book_id,new.initiator_book_id) and state='pending';
   update public.books set status=case when coalesce(new.agreement_type='temporary',loan) then 'temporarily_given' else 'swapped' end
    where id in (new.target_book_id,new.initiator_book_id);
 end if;
 return new;
end $$;
create trigger apply_barter after update on public.exchange_transactions for each row execute function public.apply_barter();

-- Preserve public reading, restrict profile writes (including wishlist_books).
create policy profile_own_insert on public.profiles as restrictive for insert to anon,authenticated
 with check(id=auth.uid()::text);
create policy profile_own_edit on public.profiles as restrictive for update to anon,authenticated
 using(id=auth.uid()::text) with check(id=auth.uid()::text);
create policy profile_own_delete on public.profiles as restrictive for delete to anon,authenticated
 using(id=auth.uid()::text);
