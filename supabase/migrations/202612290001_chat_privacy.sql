-- Restrict the legacy permissive policy, including realtime and upsert.
create policy kitto_chat_participant on public.chats as restrictive for all to public
 using (auth.uid()::text in (owner_id,initiator_id))
 with check (auth.uid()::text in (owner_id,initiator_id));
