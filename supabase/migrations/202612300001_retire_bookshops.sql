-- Disable the legacy storefront even for older clients.
drop policy if exists create_shop on public.bookshops;
drop policy if exists edit_shop on public.bookshops;
drop policy if exists public_shop on public.bookshops;
revoke execute on function public.kitto_shop_counts() from anon, authenticated;
delete from public.bookshops where name = 'Ziyo Kitoblari';
