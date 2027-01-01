create table public.kitto_admin_log (
 id bigint generated always as identity primary key,
 actor uuid not null, book text not null, title text not null,
 action text not null, created_at timestamptz not null default now()
);
alter table public.kitto_admin_log enable row level security;
revoke all on public.kitto_admin_log from anon, authenticated, public;

-- Only the verified server endpoint and the private bot can call these functions.
create function public.kitto_admin_snapshot() returns jsonb
language sql stable security definer set search_path='' as $$
 with accounts as (
 select id::text,created_at,last_sign_in_at,confirmed_at is not null confirmed
 from auth.users where deleted_at is null and is_anonymous is not true
 ), days as (
 select (now() at time zone 'Asia/Tashkent')::date - i as day from generate_series(0,13) i
 )
 select jsonb_build_object(
 'users',(select count(*) from accounts),
 'confirmed',(select count(*) from accounts where confirmed),
 'joined',(select count(*) from accounts where created_at>=now()-interval '7 days'),
 'signed',(select count(*) from accounts where last_sign_in_at>=now()-interval '7 days'),
 'profiles',(select count(*) from public.profiles),
 'books',(select count(*) from public.books),
 'active',(select count(*) from public.books where status='active'),
 'swapped',(select count(*) from public.books where status='swapped'),
 'reading',(select count(*) from public.books where status='temporarily_given'),
 'requests',(select count(*) from public.book_requests),
 'pending',(select count(*) from public.book_requests where state='pending'),
 'votes',(select coalesce(sum(votes_count),0) from public.regional_votes),
 'wanted',(select count(*) from public.wanted_books),
 'trend',(select jsonb_agg(t order by day) from (
 select day,count(a.id) as n from days left join accounts a on (a.created_at at time zone 'Asia/Tashkent')::date=day group by day
 ) t),
 'members',array(select to_jsonb(t) from (
 select a.id,coalesce(nullif(p.name,''),'Profil to‘ldirilmagan') title,p.city detail,
 case when a.confirmed then 'confirmed' else 'unconfirmed' end status,a.created_at,a.last_sign_in_at
 from accounts a left join public.profiles p on p.id=a.id order by a.created_at desc limit 500
 ) t),
 'listings',array(select to_jsonb(t) from (
 select b.id,b.title,concat_ws(' · ',b.author,b.owner_name,b.city) detail,b.status,b.created_at,
 exists(select from public.book_requests r where r.book=b.id and r.state in ('pending','reserved','reading')) locked
 from public.books b order by b.created_at desc limit 500
 ) t),
 'tickets',array(select to_jsonb(t) from (
 select r.id,r.title,concat_ws(' → ',a.name,b.name) detail,r.state status,r.created_at
 from public.book_requests r left join public.profiles a on a.id=r.reader_id left join public.profiles b on b.id=r.owner_id
 order by r.created_at desc limit 500
 ) t),
 'searches',array(select to_jsonb(t) from (
 select id,title,concat_ws(' · ',author,region) detail,kind status,created_at from public.wanted_books order by created_at desc limit 500
 ) t),
 'history',array(select to_jsonb(t) from (
 select l.id,l.title,p.name detail,l.action status,l.created_at from public.kitto_admin_log l left join public.profiles p on p.id=l.actor::text order by l.id desc limit 500
 ) t)
 );
$$;
revoke all on function public.kitto_admin_snapshot() from public,anon,authenticated;
grant execute on function public.kitto_admin_snapshot() to service_role;

create function public.kitto_admin_moderate(actor_id uuid,listing text,expected text,operation text)
returns boolean language plpgsql security definer set search_path='' as $$
declare b public.books%rowtype;
begin
 select * into b from public.books where id=listing for update;
 if not found or b.status is distinct from expected or b.status not in ('active','swapped')
 or exists(select from public.book_requests where book=listing and state in ('pending','reserved','reading'))
 then return false; end if;
 if operation='delete' then
   delete from public.books where id=listing;
 elsif operation='close' and b.status='active' then
   update public.books set status='swapped' where id=listing;
 elsif operation='restore' and b.status='swapped' then
   update public.books set status='active' where id=listing;
 else return false;
 end if;
 insert into public.kitto_admin_log(actor,book,title,action) values(actor_id,listing,b.title,operation);
 return true;
end $$;
revoke all on function public.kitto_admin_moderate(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.kitto_admin_moderate(uuid,text,text,text) to service_role;
