'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bookmark } from 'lucide-react';

export function SavedLink() {
  const active = usePathname() === '/wishlist';
  return (
    <Link href="/wishlist" className="saved-link" title="Saqlanganlar"
      aria-label="Saqlanganlar" aria-current={active ? 'page' : undefined}>
      <Bookmark size={19} strokeWidth={1.8} fill={active ? 'currentColor' : 'none'} aria-hidden />
    </Link>
  );
}
