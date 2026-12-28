'use client';

import { createContext, useContext, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './Sidebar';

const Menu = createContext<(() => void) | null>(null);
export const useWorkspaceMenu = () => useContext(Menu);

export function Workspace({children}: {children: React.ReactNode}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  if (['/', '/login', '/admin'].includes(path) || path.startsWith('/auth/')) return children;
  const catalog = path === "/store" || path.startsWith("/catalog/");
  return (
    <Menu.Provider value={() => setOpen(true)}>
      <div className={catalog ? "workspace storefront" : "workspace with-rail"}>
        <Sidebar mobileOpen={open} onCloseMobile={() => setOpen(false)} />
        {children}
      </div>
    </Menu.Provider>
  );
}
