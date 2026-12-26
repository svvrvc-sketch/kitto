alter table public.bookshops
 add column region text not null default '' check(length(region)<=64),
 add column format text not null default '' check(format in ('','Onlayn','An’anaviy','Onlayn va an’anaviy')),
 add column genres text[] not null default '{}' check(cardinality(genres)<=12 and length(genres::text)<=500),
 add column delivery text[] not null default '{}' check(delivery <@ array['Olib ketish','Shahar bo‘ylab','O‘zbekiston bo‘ylab'] and cardinality(delivery)<=3),
 add column hours text not null default '' check(length(hours)<=80);
grant insert(region,format,genres,delivery,hours),update(region,format,genres,delivery,hours) on public.bookshops to authenticated;
