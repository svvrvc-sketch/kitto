'use client';

import { useState } from 'react';
import { Bell, Menu, Sun, Moon, Inbox } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BackLink, markActivityVisit } from './BackLink';
import { Sidebar } from './Sidebar';

import { useTheme } from '@/context/ThemeContext';

export function RequestsLink() {
  const path = usePathname();
  if (path === '/activity/requests') return null;
  return (
    <Link href="/activity/requests" onClick={markActivityVisit} className="requests-link grid size-11 place-items-center"
      aria-label="So‘rovlarim" title="So‘rovlarim">
      <Inbox size={19} strokeWidth={1.7} aria-hidden />
    </Link>
  );
}

export function TopActions() {
  const path = usePathname();
  const {isDark,toggleTheme} = useTheme();
  return <div className="ml-auto flex items-center">
    <RequestsLink />
    <button type="button" className="grid size-11 place-items-center" onClick={toggleTheme}
      title={isDark ? 'Yorug‘ rejim' : 'Qorong‘i rejim'}>
      {isDark ? <Sun size={18}/> : <Moon size={18}/>}
    </button>
    {path !== '/activity' && <Link className="grid size-11 place-items-center" href="/activity" onClick={markActivityVisit} aria-label="Bildirishnoma"><Bell size={19}/></Link>}
  </div>;
}

export function MobileBar({ title }: { title: string }) {
  const path = usePathname();
  const activity = path === '/activity' || path === '/activity/requests';
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="mobile-page-bar" role="banner">
        {activity ? <BackLink compact fallback={path === '/activity' ? '/' : '/wishlist'} /> :
        <button type="button" aria-label="Menyu" aria-expanded={open} onClick={() => setOpen(true)}>
          <Menu size={20} />
        </button>}
        <span className="truncate">{title}</span>
        <TopActions />
      </div>
      <Sidebar drawerOnly mobileOpen={open} onCloseMobile={() => setOpen(false)} />
    </>
  );
}
