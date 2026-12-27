create function public.kitto_shop_counts() returns table(shop_id text, total bigint)
language sql stable security invoker set search_path='' as $$
 select s.owner_id::text,count(b.id) from public.bookshops s
 left join public.books b on b.owner_id=s.owner_id and b.status='active' and b.swap_term->>'type'='sale'
 where s.published group by s.owner_id
$$;
revoke all on function public.kitto_shop_counts() from public;
grant execute on function public.kitto_shop_counts() to authenticated,anon;
