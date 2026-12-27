-- Only new activity enters the existing private outbox. Never replay history.
create function public.kitto_queue_activity() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  actor_id text := auth.uid()::text;
  thread_id text;
begin
  if tg_table_name = 'reader_activity' then
    if new.reader = new.actor or new.actor is distinct from actor_id then return new; end if;
    if new.kind not in ('wish','follow','pending','reserved','reading','returned','completed','cancelled','declined') then return new; end if;
    insert into public.reader_notices(dedupe,recipient,actor,kind,ref)
    values(case when new.kind='wish' then 'wish:'||new.book||':'||new.reader
                else 'activity:'||new.id::text end,
           new.reader,new.actor,new.kind,new.book)
    on conflict (dedupe) do nothing;
  else
    -- Bot-side acceptance already queues its own notification.
    if actor_id is null or actor_id not in (new.owner_id,new.borrower_id)
       or new.status not in ('accepted','declined','completed') or old.status is not distinct from new.status then return new; end if;
    select ref into thread_id from public.reader_notices
      where proposal=new.id and recipient=new.owner_id and actor=new.borrower_id
      order by id desc limit 1;
    if thread_id is null then return new; end if;
    insert into public.reader_notices(dedupe,recipient,actor,kind,ref)
    values(case when new.status='accepted' then 'accept:'||new.id else 'swap:'||new.status||':'||new.id end,
      case when actor_id=new.owner_id then new.borrower_id else new.owner_id end,
      actor_id,case when new.status='accepted' then 'accepted' else 'swap_'||new.status end,thread_id)
    on conflict (dedupe) do nothing;
  end if;
  return new;
end $$;
revoke all on function public.kitto_queue_activity() from public,anon,authenticated;
create index reader_notice_proposals on public.reader_notices(proposal) where proposal is not null;
create trigger kitto_activity_notice after insert on public.reader_activity
for each row execute function public.kitto_queue_activity();
create trigger kitto_exchange_notice after update of status on public.exchange_transactions
for each row execute function public.kitto_queue_activity();
