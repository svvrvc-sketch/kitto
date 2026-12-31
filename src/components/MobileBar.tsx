'use client';

import { useState } from 'react';
import { Bell, Menu, Sun, Moon } from 'lucide-react';
import Link from 'next/link';
import { Sidebar } from './Sidebar';

import { useTheme } from '@/context/ThemeContext';

export function TopActions() {
  const {isDark,toggleTheme} = useTheme();
  return <div className="ml-auto flex items-center">
    <button type="button" className="grid size-11 place-items-center" onClick={toggleTheme}
      title={isDark ? 'Yorug‘ rejim' : 'Qorong‘i rejim'}>
      {isDark ? <Sun size={18}/> : <Moon size={18}/>}
    </button>
    <Link className="grid size-11 place-items-center" href="/activity" aria-label="Bildirishnoma"><Bell size={19}/></Link>
  </div>;
}

export function MobileBar({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="mobile-page-bar" role="banner">
        <button type="button" aria-label="Menyu" aria-expanded={open} onClick={() => setOpen(true)}>
          <Menu size={20} />
        </button>
        <span className="truncate">{title}</span>
        <TopActions />
      </div>
      <Sidebar drawerOnly mobileOpen={open} onCloseMobile={() => setOpen(false)} />
    </>
  );
}
