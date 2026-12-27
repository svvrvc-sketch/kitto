-- Existing title-only requests stay visible. No contact details or coordinates.
alter table public.wanted_books
 add column cover_url text check(length(cover_url)<=1024 and cover_url like 'https://%'),
 add column genre text check(length(genre)<=80),
 add column condition text check(length(condition)<=30),
 add column note text check(length(note)<=500),
 add column region text check(length(region)<=80),
 add column kind text check(kind in ('sale','rent','gift','permanent','temporary')),
 add column budget bigint check(budget between 1 and 999999999999),
 add column period text check(period in ('1_week','2_weeks','1_month'));
grant insert(cover_url,genre,condition,note,region,kind,budget,period) on public.wanted_books to authenticated;

create function public.wanted_listings(search_text text default '', mine_only boolean default false, start_at integer default 0)
returns table(id uuid,title text,author text,created_at timestamptz,mine boolean,
 cover_url text,genre text,condition text,note text,region text,kind text,budget bigint,period text)
language sql stable security definer set search_path='' as $$
 select b.id,b.title,b.author,b.created_at,b.mine,w.cover_url,w.genre,w.condition,w.note,w.region,w.kind,w.budget,w.period
 from public.wanted_board(search_text,mine_only,start_at) b join public.wanted_books w on w.id=b.id
 order by b.created_at desc,b.id
$$;
revoke all on function public.wanted_listings(text,boolean,integer) from public;
grant execute on function public.wanted_listings(text,boolean,integer) to anon,authenticated;
