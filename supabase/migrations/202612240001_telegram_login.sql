-- Service-only login state survives Vercel instance changes.
create table public.kitto_telegram_login (
  telegram_id bigint primary key,
  account uuid not null default gen_random_uuid() unique,
  phone text,
  name text not null,
  username text,
  challenge text unique,
  digest text,
  expires_at timestamptz,
  sent_at timestamptz,
  attempts integer not null default 0
);
alter table public.kitto_telegram_login enable row level security;
revoke all on public.kitto_telegram_login from public, anon, authenticated;
grant select, insert, update on public.kitto_telegram_login to service_role;

create function public.kitto_consume_code(p_challenge text,p_digest text)
returns table(account uuid, phone text, name text, username text, telegram_id bigint)
language plpgsql security invoker set search_path = '' as $$
declare r public.kitto_telegram_login%rowtype;
begin
  select * into r from public.kitto_telegram_login t
    where t.challenge=p_challenge and t.expires_at>now() and t.attempts<5
      and t.digest is not null and t.phone is not null for update;
  if not found then return; end if;
  if r.digest is distinct from p_digest then
    update public.kitto_telegram_login t set attempts=t.attempts+1 where t.telegram_id=r.telegram_id;
    return;
  end if;
  update public.kitto_telegram_login t set challenge=null,digest=null,expires_at=null
    where t.telegram_id=r.telegram_id;
  return query select r.account,r.phone,r.name,r.username,r.telegram_id;
end $$;
revoke all on function public.kitto_consume_code(text,text) from public,anon,authenticated;
grant execute on function public.kitto_consume_code(text,text) to service_role;

-- A Telegram retry during the cooldown must not erase the code already delivered.
create function public.kitto_begin_login(p_id bigint,p_name text,p_username text,p_challenge text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.kitto_telegram_login as t(telegram_id,name,username,challenge,expires_at)
    values (p_id,p_name,p_username,p_challenge,now()+interval '5 minutes')
  on conflict (telegram_id) do update set
    name=excluded.name,username=excluded.username,challenge=excluded.challenge,
    expires_at=excluded.expires_at,digest=null,attempts=0
  where t.sent_at is null or t.sent_at<now()-interval '30 seconds';
  return found;
end $$;
revoke all on function public.kitto_begin_login(bigint,text,text,text) from public,anon,authenticated;
grant execute on function public.kitto_begin_login(bigint,text,text,text) to service_role;
