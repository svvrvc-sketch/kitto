-- Trust only server-managed Telegram metadata, including when a username is removed.
create or replace function public.kitto_sync_verified_contact()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  metadata jsonb;
begin
  if tg_op = 'UPDATE' and new.id is distinct from old.id then
    raise exception 'Profile identity cannot change';
  end if;
  select raw_app_meta_data into metadata from auth.users where id::text = new.id::text;
  if nullif(metadata->>'kitto_telegram', '') is not null
     and nullif(metadata->>'kitto_phone', '') is not null then
    new.provider := 'telegram';
    new.contact := metadata->>'kitto_phone';
    new.telegram_username := nullif(metadata->>'kitto_username', '');
  end if;
  return new;
end;
$$;
revoke all on function public.kitto_sync_verified_contact() from public;
drop trigger if exists kitto_verified_contact on public.profiles;
create trigger kitto_verified_contact before insert or update on public.profiles
for each row execute function public.kitto_sync_verified_contact();
