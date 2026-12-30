'use client';

import { SavedLink } from '@/components/SavedLink';
import { useState } from 'react';
import { Bell, Menu } from 'lucide-react';
import Link from 'next/link';
import { Sidebar } from './Sidebar';

export function MobileBar({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="mobile-page-bar" role="banner">
        <button type="button" aria-label="Menyu" aria-expanded={open} onClick={() => setOpen(true)}>
          <Menu size={20} />
        </button>
        <span className="truncate">{title}</span>
        <SavedLink />
        <Link href="/activity" aria-label="Faoliyat va bildirishnomalar"><Bell size={19} /></Link>
      </div>
      <Sidebar drawerOnly mobileOpen={open} onCloseMobile={() => setOpen(false)} />
    </>
  );
}
