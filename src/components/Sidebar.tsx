'use client';

import { SUPPORT_TELEGRAM } from '@/lib/support';
import { KittoImage } from '@/components/KittoImage';
import { useLayer } from '@/components/useLayer';
import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  BookOpen,
  MessageSquare,
  Bookmark,
  User as UserIcon,
  Plus,
  LogOut,
  ShieldCheck,
  HelpCircle,
  X,
  Sun,
  Moon,
  House,
  Settings,
  Library,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { useTheme } from '@/context/ThemeContext';
import { Logo, LogoIcon } from './Logo';

export interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  desktop?: boolean;
  drawerOnly?: boolean;
}

const SidebarInner: React.FC<SidebarProps> = ({
  mobileOpen = false,
  onCloseMobile,
  desktop = false,
  drawerOnly = false,
}) => {
  const drawer = useLayer(mobileOpen, onCloseMobile, 'Menyu');
  React.useEffect(() => {
    if (!mobileOpen) return;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const hide = () => { if (desktop.matches) onCloseMobile?.(); };
    hide();
    desktop.addEventListener('change', hide);
    return () => desktop.removeEventListener('change', hide);
  }, [mobileOpen, onCloseMobile]);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get('tab') || 'overview';
  const { user, isAuthenticated, logout, openAuthModal } = useAuth();
  const { totalUnreadCount } = useChat();
  const { isDark, toggleTheme } = useTheme();

  const isLinkActive = (path: string, tab?: string) => {
    if (tab) {
      return pathname === path && currentTab === tab;
    }
    return pathname === path;
  };

  const navItems: Array<{
    group: string;
    items: Array<{
      label: string;
      href: string;
      icon: typeof BookOpen;
      active: boolean;
      badge?: string;
      badgeColor?: string;
    }>;
  }> = [
    {
      group: 'ASOSIY',
      items: [
        {
          label: 'Bosh sahifa',
          href: '/',
          icon: House,
          active: pathname === '/',
        },
        {
          label: 'Kitoblar katalogi',
          href: '/catalog',
          icon: Library,
          active: pathname.startsWith('/catalog') || pathname.startsWith('/book/') || pathname === '/wanted',
        },
      ],
    },
    {
      group: 'SHAXSIY KABINET',
      items: [
        {
          label: 'Shaxsiy kabinet',
          href: '/cabinet',
          icon: UserIcon,
          active: isLinkActive('/cabinet', 'overview'),
        },
        {
          label: 'Suhbatlar',
          href: '/messages',
          icon: MessageSquare,
          badge: totalUnreadCount > 0 ? String(totalUnreadCount) : undefined,
          badgeColor: 'bg-emerald-600 text-white',
          active: isLinkActive('/messages'),
        },
        {
          label: 'Mening javonim',
          href: '/wishlist',
          icon: Bookmark,
          active: isLinkActive('/wishlist'),
        },
      ],
    },
    {
      group: 'PROFIL',
      items: [
        {
          label: 'Sozlamalar',
          href: '/cabinet?tab=profile',
          icon: Settings,
          active: isLinkActive('/cabinet', 'profile'),
        },
      ],
    },
    {
      group: 'YORDAM',
      items: [
        {
          label: 'Qo‘llanma',
          href: '/how-it-works',
          icon: HelpCircle,
          active: pathname === '/how-it-works' || isLinkActive('/cabinet', 'guide'),
        },
        {
          label: 'Xavfsizlik qoidalari',
          href: '/safety',
          icon: ShieldCheck,
          active: pathname === '/safety' || isLinkActive('/cabinet', 'safety'),
        },
        {
          label: 'Yordam',
          href: `https://t.me/${SUPPORT_TELEGRAM}`,
          icon: MessageSquare,
          active: false,
        },
        {
          label: 'Kitto haqida',
          href: '/about',
          icon: BookOpen,
          active: pathname === '/about',
        },
      ],
    },
  ];

  const sections = drawerOnly && pathname === '/'
    ? navItems.map(group => ({ ...group, items: group.items.filter(item => item.href !== '/') }))
    : navItems;

  // Desktop hover rail
  if (desktop) {
    const groups = [
      { name: 'Asosiy', items: navItems.filter(({group}) => group === 'ASOSIY' || group === 'SHAXSIY KABINET').flatMap(group => group.items)
        .filter(item => !['/', '/cabinet'].includes(item.href)) },
      { name: 'Yordam', items: navItems.filter(({group}) => group === 'YORDAM').flatMap(group => group.items) },
    ];
    const signedIn = isAuthenticated && user;
    return (
      <aside className="kit-rail" aria-label="Yon panel">
        <Link className="rail-home" href="/" aria-label="Kitto — Bosh sahifa">
          <LogoIcon size={32} />
          <span className="kit-wordmark text-xl font-semibold">Kitto<span className="text-[var(--accent)]">•</span></span>
        </Link>
        <Link className="rail-add" href="/add-book">
          <Plus size={19} /><span>Kitob qo‘shish</span>
        </Link>
        <nav aria-label="Asosiy menyu">
          {groups.map(group => (
            <div key={group.name} role="group" aria-label={group.name}>
              {group.items.map(({icon: Icon, ...item}) => (
                <Link key={item.href} href={item.href} aria-current={item.active ? 'page' : undefined}
                  {...(item.href.startsWith('https://') ? {target: '_blank', rel: 'noreferrer'} : {})}>
                  <Icon size={18} strokeWidth={1.7} />
                  <span>{item.label}</span>
                  {item.badge && <i aria-label={item.badge} className="rail-dot" />}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="rail-account" role="group" aria-label="Hisob">
          {signedIn ? (
            <Link href="/cabinet" aria-current={isLinkActive('/cabinet','overview') ? 'page' : undefined}>
              {user.avatar ? <KittoImage width={60} height={60} avatarFallback={user.name}
                src={user.avatar} alt="" className="size-7 rounded-full object-cover" />
                : <b className="grid size-7 place-items-center rounded-full bg-[var(--wash)] text-[var(--accent)]">{(user.name || 'K')[0].toUpperCase()}</b>}
              <span>{user.name || 'Shaxsiy kabinet'}</span>
            </Link>
          ) : <button onClick={() => openAuthModal()}><UserIcon size={18}/><span>Kirish</span></button>}
          <Link href="/cabinet?tab=profile" aria-current={isLinkActive('/cabinet','profile') ? 'page' : undefined}>
            <Settings size={18}/><span>Sozlamalar</span>
          </Link>
          <button onClick={toggleTheme}>
            {isDark ? <Sun size={18}/> : <Moon size={18}/>}<span>{isDark ? 'Yorug‘ rejim' : 'Tungi rejim'}</span>
          </button>
          {signedIn && <button onClick={logout} title="Tizimdan chiqish">
            <LogOut size={18}/><span>Tizimdan chiqish</span>
          </button>}
        </div>
      </aside>
    );
  }

  // Mobile drawer
  const content = (
    <aside className="account-rail h-full w-full max-w-full flex flex-col justify-between p-4 bg-white dark:bg-[#222820] border-r border-stone-200 dark:border-stone-800 text-stone-900 dark:text-stone-100 select-none shrink-0 transition-all duration-200">
      <div className="space-y-4">
        {/* 2. Brand */}
        <div className="flex items-center justify-between px-2 pt-1 pb-1">
          <Link href="/" aria-label="Kitto — Bosh sahifa" onClick={onCloseMobile} className="flex min-h-11 items-center gap-2.5 rounded-xl">
            <Logo />
          </Link>

          <div className="flex items-center gap-1">

            {onCloseMobile && (
              <button
                onClick={onCloseMobile}
                className="lg:hidden p-1.5 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-500"
                title="Yopish"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* 3. Action Button: Kitob joylash */}
        <div>
          <Link
            href="/add-book"
            onClick={onCloseMobile}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-semibold text-xs shadow-xs transition-all"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Kitob qo&#39;shish</span>
          </Link>
        </div>

        {/* 4. Navigation Sections */}
        <nav className="rail-groups" aria-label="Asosiy menyu">
          {sections.map((section) => (
            <div key={section.group} role="group" aria-label={section.group}>
              <div className="space-y-0.5">
                {section.items.map((item, itemIdx) => {
                  const Icon = item.icon;
                  const active = item.active;

                  return (
                    <Link
                      key={itemIdx}
                      href={item.href} aria-current={active ? 'page' : undefined}
                  {...(item.href.startsWith('https://') ? {target: '_blank', rel: 'noreferrer'} : {})}
                      onClick={onCloseMobile}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        active
                          ? 'bg-amber-600 text-white dark:bg-amber-600 dark:text-white shadow-xs'
                          : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800/80 hover:text-stone-900 dark:hover:text-stone-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-stone-500 dark:text-stone-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${item.badgeColor || 'bg-amber-500 text-white'}`}>
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* 5. Footer: User Status Card & Logout */}
      <div className="pt-3 border-t border-stone-200/80 dark:border-stone-800">
        {isAuthenticated && user ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between p-2 rounded-xl bg-stone-100/80 dark:bg-stone-800/60">
              <div className="flex items-center gap-2.5 min-w-0">
                {user.avatar ? (
                  <KittoImage width={80} height={80}
                    avatarFallback={user.name} src={user.avatar}
                    alt={user.name || 'Kitobxon'}
                    className="w-8 h-8 rounded-full object-cover border border-stone-200 dark:border-stone-700 shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-amber-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {(user.name || 'K').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate text-stone-900 dark:text-stone-100">
                    {user.name || 'Kitobxon'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={toggleTheme}
                  className="p-1.5 rounded-lg hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-500 hover:text-amber-500 transition-colors"
                  title="Mavzuni almashtirish"
                >
                  {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => { onCloseMobile?.(); logout(); }}
                  className="p-1.5 rounded-lg hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-500 hover:text-red-600 transition-colors"
                  aria-label="Tizimdan chiqish" title="Tizimdan chiqish"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => { onCloseMobile?.(); openAuthModal(); }}
              className="flex-1 py-2.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-xs"
            >
              <span>Kirish</span>
            </button>
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors shrink-0"
              title="Mavzuni almashtirish"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>
    </aside>
  );

  if (!drawerOnly) return content;

  return (
    <>
      {/* Mobile Drawer Backdrop & Slide-over */}
      {drawer.visible && (
        <div {...drawer.props} className="drawer lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-[#222820] shadow-2xl z-10 animate-in slide-in-from-left duration-200 overflow-y-auto">
            {content}
          </div>
        </div>
      )}
    </>
  );
};

export const Sidebar: React.FC<SidebarProps> = (props) => {
  return (
    <Suspense fallback={null}>
      <SidebarInner {...props} />
    </Suspense>
  );
};

export function DesktopSidebar() {
  const pathname = usePathname();
  if (/^\/(admin|auth|login)(\/|$)/.test(pathname)) return null;
  return (
    <div className="desktop-sidebar">
      <Sidebar desktop />
    </div>
  );
}
