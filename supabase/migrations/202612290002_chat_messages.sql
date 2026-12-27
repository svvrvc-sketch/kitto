-- Keep message history authoritative on stale client upserts, including read receipts.
create function public.kitto_merge_messages() returns trigger language plpgsql set search_path='' as $$
declare uid text:=auth.uid()::text; prior jsonb:='[]'; merged jsonb; incoming jsonb;
begin
 if current_user not in ('authenticated','anon') then return new; end if;
 if tg_op='UPDATE' then
   if (old.owner_id,old.initiator_id,old.book_id,old.id) is distinct from
      (new.owner_id,new.initiator_id,new.book_id,new.id) then raise exception 'Immutable chat'; end if;
   prior:=coalesce(old.messages,'[]');
 end if;
 incoming:=coalesce(new.messages,'[]');
 if exists(select 1 from jsonb_array_elements(incoming) i where nullif(i->>'id','') is null
   or (i->>'senderId' is distinct from uid and not exists(
    select 1 from jsonb_array_elements(prior) p where p->>'id'=i->>'id')))
   or exists(select 1 from jsonb_array_elements(incoming) i group by i->>'id' having count(*)>1)
 then raise exception 'Invalid sender or duplicate message'; end if;
 if tg_op='INSERT' then return new; end if;
 with a as (select * from jsonb_array_elements(prior) with ordinality x(m,pos)),
 b as (select * from jsonb_array_elements(incoming) with ordinality x(m,pos))
 select coalesce(jsonb_agg(case
   when a.m is null then b.m - 'editedAt' - 'deletedAt'
   when b.m is null or a.m ? 'deletedAt' then a.m
   else a.m ||
     (case when a.m->>'senderId'<>uid and b.m->>'isRead'='true' then '{"isRead":true}'::jsonb else '{}'::jsonb end) ||
     (case when a.m ? 'proposal' and b.m#>>'{proposal,proposal_id}'=a.m#>>'{proposal,proposal_id}'
       then jsonb_build_object('proposal',b.m->'proposal') else '{}'::jsonb end)
   end order by a.pos nulls last,b.pos),'[]') into merged
 from a full join b on a.m->>'id'=b.m->>'id';
 new.messages:=merged;
 return new;
end $$;
create trigger kitto_merge_history before update on public.chats for each row execute function public.kitto_merge_messages();
-- AFTER INSERT avoids validating the INSERT candidate of an ON CONFLICT UPDATE.
create trigger kitto_validate_first after insert on public.chats for each row execute function public.kitto_merge_messages();

create function public.kitto_change_message(p_chat text,p_id text,p_text text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid text:=auth.uid()::text; history jsonb; m jsonb; idx int; latest jsonb;
begin
 select messages into history from public.chats
 where id=p_chat and uid in(owner_id,initiator_id) for update;
 if not found or uid is null then raise exception 'Unavailable'; end if;
 select value,ordinality-1 into m,idx from jsonb_array_elements(history) with ordinality
 where value->>'id'=p_id;
 if not found or m->>'senderId' is distinct from uid or m ? 'deletedAt'
    or coalesce(m->>'type','text')<>'text' or m->'proposal'->>'proposal_id' is not null
 then raise exception 'Unavailable'; end if;
 if p_text is null then
   m:=jsonb_build_object('id',p_id,'senderId',uid,'deletedAt',now());
 elsif length(btrim(p_text)) between 1 and 4096 then
   m:=m||jsonb_build_object('text',btrim(p_text),'editedAt',now());
 else raise exception 'Invalid text'; end if;
 history:=jsonb_set(history,array[idx::text],m);
 select value into latest from jsonb_array_elements(history) with ordinality
 where not(value ? 'deletedAt') order by ordinality desc limit 1;
 update public.chats set messages=history,last_message_text=latest->>'text',
 last_message_time=nullif(latest->>'createdAt','')::timestamptz where id=p_chat;
 return history;
end $$;
revoke all on function public.kitto_change_message(text,text,text) from public,anon;
grant execute on function public.kitto_change_message(text,text,text) to authenticated;
