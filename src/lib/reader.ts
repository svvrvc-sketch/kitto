import { exchangeable } from '@/lib/listings';
import type { Book } from '@/types/book';
import type { UserProfile } from '@/types/auth';

export function norm(s: string) {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‘’ʻʼ`']/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
function wants(titles: string[] | undefined, title: string) {
  return !!titles?.some((t) => norm(t) === norm(title));
}
export function score(b: Book, u: UserProfile | null) {
  return (
    Number(wants(u?.wishlistBooks, b.title)) * 3 +
    Number(wants(u?.favoriteGenres, b.category || b.genre || ''))
  );
}
export function matches(books: Book[], user: UserProfile | null) {
  if (!user) return [];
  const available = books.filter(
    (b) =>
      b.status === 'active' &&
      !b.isCompleted &&
      exchangeable(b),
  );
  const mine = available.filter((b) => b.ownerId === user.id);
  return available.flatMap((b) => {
    if (b.ownerId === user.id || !wants(user.wishlistBooks, b.title)) return [];
    const offer = mine.find(
      (m) =>
        m.swapTerm?.type === b.swapTerm?.type &&
        wants(b.ownerWishlist, m.title),
    );
    return offer ? [{ book: b, offer }] : [];
  });
}
export function isbnCode(raw: string) {
  const s = raw.normalize('NFKC').replace(/^\s*ISBN(?:-1[03])?:?\s*/i,'').replace(/[\s‐‑–—-]/g, '').toUpperCase();
  if (
    /^97[89]\d{10}$/.test(s) &&
    Array.from(s).reduce((n, c, i) => n + Number(c) * (i % 2 ? 3 : 1), 0) %
      10 ===
      0
  )
    return s;
  if (
    /^\d{9}[\dX]$/.test(s) &&
    Array.from(s).reduce(
      (n, c, i) => n + (c === 'X' ? 10 : Number(c)) * (10 - i),
      0,
    ) %
      11 ===
      0
  )
    return s;
  return '';
}

export function canonicalIsbn(value: string) {
  const code = isbnCode(value);
  if (code.length !== 10) return code;
  const base = "978" + code.slice(0, 9);
  const sum = Array.from(base).reduce(
    (acc, d, i) => acc + Number(d) * (i % 2 ? 3 : 1),
    0,
  );
  return base + ((10 - (sum % 10)) % 10);
}
