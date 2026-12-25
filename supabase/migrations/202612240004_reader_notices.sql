-- Delivery is service-only. Resolve recipients from verified login metadata at send time.
create table public.reader_notices(
 id bigint generated always as identity primary key, dedupe text unique not null,
 recipient text not null, actor text not null, kind text not null, ref text not null,
 proposal text, available timestamptz default now(), attempts integer default 0, sent timestamptz
);
alter table public.reader_notices enable row level security;
revoke all on public.reader_notices from public,anon,authenticated;
grant select,update on public.reader_notices to service_role;
create index reader_notice_pending on public.reader_notices(available) where sent is null;
create function public.kitto_notify() returns trigger language plpgsql security definer set search_path='' as $$
declare m jsonb; sender text; other_party text; pid text;
begin
 if tg_table_name='books' then
   if new.status='active' and new.owner_id=auth.uid()::text then
     insert into public.reader_notices(dedupe,recipient,actor,kind,ref)
     select 'wish:'||new.id||':'||p.id,p.id,new.owner_id,'wish',new.id from public.profiles p
     where p.id<>new.owner_id and exists(select from unnest(p.wishlist_books) title
       where lower(regexp_replace(title,'[‘’ʻʼ'' ]','','g'))=lower(regexp_replace(new.title,'[‘’ʻʼ'' ]','','g')))
     on conflict do nothing;
   end if;
 else
   if jsonb_typeof(new.messages)<>'array' then return new; end if;
   m:=new.messages->-1;
   sender:=m->>'senderId';
   if sender is null or sender is distinct from auth.uid()::text or sender not in(new.owner_id,new.initiator_id) or m->>'id' is null then return new; end if;
   other_party:=case when sender=new.owner_id then new.initiator_id else new.owner_id end;
   pid:=m#>>'{proposal,proposal_id}';
   if pid is not null and not exists(select from public.exchange_transactions e where e.id=pid and e.owner_id=other_party and e.borrower_id=sender and e.target_book_id=new.book_id and e.status='pending') then pid:=null; end if;
   insert into public.reader_notices(dedupe,recipient,actor,kind,ref,proposal)
   values('msg:'||new.id||':'||(m->>'id'),other_party,sender,'chat',new.id,pid) on conflict do nothing;
 end if;
 return new;
end;
$$;
create trigger kitto_new_title after insert on public.books for each row execute function public.kitto_notify();
create trigger kitto_new_message after insert or update of messages on public.chats for each row execute function public.kitto_notify();

create function public.kitto_due() returns void language sql security definer set search_path='' as $$
 insert into public.reader_notices(dedupe,recipient,actor,kind,ref)
 select 'due:'||id||':'||(loan_info->>'dueAt'),loan_info->>'lentToUserId',owner_id,'due',id
 from public.books where status='temporarily_given' and loan_info->>'lentToUserId' is not null
 and left(loan_info->>'dueAt',10) between current_date::text and (current_date+1)::text
 on conflict do nothing
$$;
create function public.kitto_claim(sender text) returns table(notice bigint,chat_id text,kind text,ref text,proposal text)
language sql security definer set search_path='' as $$
 with batch as (
 select n.id,u.raw_app_meta_data->>'kitto_telegram' as tg from public.reader_notices n join auth.users u on u.id::text=n.recipient
 where (sender is null or n.actor=sender) and n.sent is null and n.available<=now() and n.attempts<5
 and u.raw_app_meta_data->>'kitto_telegram' ~ '^[0-9]+$'
 and not exists(select from public.reader_blocks b where (b.reader=n.recipient and b.target=n.actor) or (b.reader=n.actor and b.target=n.recipient))
 and (n.kind<>'wish' or exists(select from public.books b where b.id=n.ref and b.status='active'))
 and (n.kind<>'due' or exists(select from public.books b where b.id=n.ref and b.status='temporarily_given' and b.loan_info->>'lentToUserId'=n.recipient and n.dedupe='due:'||b.id||':'||(b.loan_info->>'dueAt')))
 order by n.id limit 20 for update of n skip locked)
 update public.reader_notices n set attempts=n.attempts+1,available=now()+interval '10 minutes' from batch where n.id=batch.id
 returning n.id,batch.tg,n.kind,n.ref,n.proposal
$$;
create function public.kitto_bot_accept(notice_id bigint,telegram text) returns boolean language plpgsql security definer set search_path='' as $$
declare n public.reader_notices; t public.exchange_transactions; temp boolean;
begin
 select q.* into n from public.reader_notices q join auth.users u on u.id::text=q.recipient
 where q.id=notice_id and u.raw_app_meta_data->>'kitto_telegram'=telegram and q.proposal is not null;
 if not found then return false; end if;
 select * into t from public.exchange_transactions e where e.id=n.proposal and e.owner_id=n.recipient and e.borrower_id=n.actor and e.status='pending' for update;
 if not found then return false; end if;
 select m#>>'{proposal,swap_agreement_type}'='temporary' into temp from public.chats c cross join lateral jsonb_array_elements(c.messages) m
 where c.id=n.ref and c.owner_id=t.owner_id and c.initiator_id=t.borrower_id and m#>>'{proposal,proposal_id}'=t.id and m#>>'{proposal,status}'='pending' and m->>'senderId'=t.borrower_id limit 1;
 if not found then return false; end if;
 perform 1 from public.books where id in(t.target_book_id,t.initiator_book_id) order by id for update;
 if not exists(select from public.books where id=t.target_book_id and owner_id=t.owner_id and status='active')
 or not exists(select from public.books where id=t.initiator_book_id and owner_id=t.borrower_id and status='active') then return false; end if;
 update public.exchange_transactions set status='accepted',updated_at=now() where id=t.id;
 update public.books set status=case when temp then 'temporarily_given' else 'swapped' end where id in(t.target_book_id,t.initiator_book_id);
 update public.chats c set messages=(select jsonb_agg(case when m#>>'{proposal,proposal_id}'=t.id then jsonb_set(jsonb_set(m,'{proposal,status}','"accepted"'),'{proposal,responded_at}',to_jsonb(now())) else m end order by pos) from jsonb_array_elements(c.messages) with ordinality x(m,pos)),updated_at=now() where c.id=n.ref;
 insert into public.reader_notices(dedupe,recipient,actor,kind,ref) values('accept:'||t.id,t.borrower_id,t.owner_id,'accepted',n.ref) on conflict do nothing;
 return true;
end;
$$;
revoke all on function public.kitto_due(),public.kitto_claim(text),public.kitto_bot_accept(bigint,text) from public,anon,authenticated;
grant execute on function public.kitto_due(),public.kitto_claim(text),public.kitto_bot_accept(bigint,text) to service_role;

-- Preserve the original due date on handover. Never invent a date for open-ended loans.
create function public.kitto_loan_dates() returns trigger language plpgsql security definer set search_path='' as $$
declare partner text; duration interval;
begin
 if new.status<>'temporarily_given' or new.loan_info is not null then return new; end if;
 if old.status=new.status and old.loan_info is not null then new.loan_info:=old.loan_info; return new; end if;
 select case when t.target_book_id=new.id then t.borrower_id else t.owner_id end into partner
 from public.exchange_transactions t where new.id in(t.target_book_id,t.initiator_book_id) and t.status in('accepted','completed')
 order by t.updated_at desc limit 1;
 duration:=case new.swap_term->>'durationPreset' when '1_week' then interval '7 days' when '2_weeks' then interval '14 days' when '1_month' then interval '1 month' end;
 if partner is not null and duration is not null then
   new.loan_info:=jsonb_build_object('lentToUserId',partner,'lentAt',now(),'dueAt',now()+duration);
 end if;
 return new;
end;
$$;
create trigger kitto_loan_dates before update of status on public.books for each row execute function public.kitto_loan_dates();

create function public.kitto_remind(book_id text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 insert into public.reader_notices(dedupe,recipient,actor,kind,ref)
 select 'manual:'||id||':'||current_date,loan_info->>'lentToUserId',owner_id,'manual',id from public.books
 where id=book_id and owner_id=auth.uid()::text and status='temporarily_given' and loan_info->>'lentToUserId' is not null
 on conflict do nothing;
 return found;
end;
$$;
revoke all on function public.kitto_remind(text) from public;
grant execute on function public.kitto_remind(text) to authenticated;
