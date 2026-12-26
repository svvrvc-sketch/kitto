create table public.reader_cart(
 reader text not null default auth.uid()::text,
 book text references public.books(id) on delete cascade,
 primary key(reader,book)
);
create table public.reader_follows(
 reader text not null default auth.uid()::text,
 target text references public.profiles(id) on delete cascade,
 primary key(reader,target),check(reader<>target)
);
create index reader_followers on public.reader_follows(target);
create table public.reader_activity(
 id uuid primary key default gen_random_uuid(),
 reader text not null, actor text not null, kind text not null,
 book text not null,title text not null,seen boolean not null default false,
 created_at timestamptz not null default now()
);
create index reader_events on public.reader_activity(reader,created_at desc);
alter table public.reader_cart enable row level security;
alter table public.reader_follows enable row level security;
alter table public.reader_activity enable row level security;
revoke all on public.reader_cart,public.reader_follows,public.reader_activity from public,anon,authenticated;
grant select,delete on public.reader_cart,public.reader_follows to authenticated;
grant insert(book) on public.reader_cart to authenticated;
grant insert(target) on public.reader_follows to authenticated;
grant select,update(seen) on public.reader_activity to authenticated;
create policy cart_owner on public.reader_cart for all to authenticated using(reader=auth.uid()::text)
 with check(reader=auth.uid()::text and exists(select from public.books b where b.id=book and b.owner_id<>reader
 and b.status='active' and b.swap_term->>'type'='sale' and b.owner_id not in(select public.kitto_blocked())));
create policy follow_owner on public.reader_follows for all to authenticated using(reader=auth.uid()::text)
 with check(reader=auth.uid()::text and target not in(select public.kitto_blocked()));
create policy activity_owner on public.reader_activity for all to authenticated
 using(reader=auth.uid()::text and actor not in(select public.kitto_blocked())) with check(reader=auth.uid()::text);

-- Submit the displayed selection together. The existing RPC verifies each live price and owner.
create function public.checkout_books(selection jsonb) returns integer
language plpgsql security invoker set search_path='' as $$
declare line record; n integer:=0;
begin
 if auth.uid() is null or jsonb_typeof(selection) is distinct from 'object' then raise exception 'Invalid selection'; end if;
 for line in select key,value from jsonb_each_text(selection) order by key loop
   delete from public.reader_cart where reader=auth.uid()::text and book=line.key;
   if not found then raise exception 'Cart changed'; end if;
   perform public.request_book(line.key,'sale',null,line.value::bigint);
   n:=n+1;
 end loop;
 if n=0 then raise exception 'Empty cart'; end if;
 return n;
end $$;
revoke all on function public.checkout_books(jsonb) from public,anon;
grant execute on function public.checkout_books(jsonb) to authenticated;

create function public.record_reader_event() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='books' then
   if new.status='active' then
     insert into public.reader_activity(reader,actor,kind,book,title)
     select distinct on (reader) reader,new.owner_id,kind,new.id,new.title from (
      select p.id as reader,'wish' as kind,1 as priority from public.profiles p where exists(
       select from unnest(p.wishlist_books) t where length(trim(t))>0 and
       strpos(lower(regexp_replace(new.title,'[‘’ʻʼ'' ]','','g')),lower(regexp_replace(t,'[‘’ʻʼ'' ]','','g')))>0)
      union all select f.reader,'follow',2 from public.reader_follows f where f.target=new.owner_id
     ) hits where reader<>new.owner_id order by reader,priority;
   end if;
 else
   if new.state='pending' and new.kind='sale' then
     delete from public.reader_cart where reader=new.reader_id and book=new.book;
   end if;
   insert into public.reader_activity(reader,actor,kind,book,title)
   values(case when auth.uid()::text=new.owner_id then new.reader_id else new.owner_id end,
     auth.uid()::text,new.state,new.book,new.title);
 end if;
 return new;
end $$;
create trigger new_reader_listing after insert on public.books for each row execute function public.record_reader_event();
create trigger new_request_event after insert or update of state on public.book_requests for each row execute function public.record_reader_event();

-- Only trusted database/service writes may assign administrator privileges.
create function public.lock_profile_role() returns trigger language plpgsql set search_path='' as $$
begin
 if current_user in ('authenticated','anon') then
   if tg_op='INSERT' then new.role:='user'; else new.role:=old.role; end if;
 end if;
 return new;
end $$;
create trigger protect_profile_role before insert or update on public.profiles
for each row execute function public.lock_profile_role();

create function public.kitto_directory() returns table(id text,name text,city text,role text)
language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select from public.profiles p where p.id=auth.uid()::text and p.role='admin') then
  raise exception 'Admin access required';
 end if;
 return query select p.id,p.name,p.city,p.role::text from public.profiles p order by p.name,p.id;
end $$;
revoke all on function public.kitto_directory() from public,anon;
grant execute on function public.kitto_directory() to authenticated;
