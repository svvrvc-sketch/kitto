'use client';

import { SUPPORT_TELEGRAM } from '@/lib/support';
import { KittoImage } from '@/components/KittoImage';
import { useLayer } from '@/components/useLayer';
import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  BookOpen,
  ArrowLeftRight,
  MessageSquare,
  Bookmark,
  Heart,
  Bell,
  User as UserIcon,
  Plus,
  LogOut,
  ShieldCheck,
  HelpCircle,
  X,
  Sun,
  Moon,
  Compass,
  Search,
  Tags,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { useTheme } from '@/context/ThemeContext';
import { LogoIcon } from './Logo';

export interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const SidebarInner: React.FC<SidebarProps> = ({
  mobileOpen = false,
  onCloseMobile,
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
  const currentTab = searchParams.get('tab') || 'my_books';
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
      group: 'KITOBLAR',
      items: [
        {
          label: 'Kitoblar katalogi',
          href: '/store',
          icon: Compass,
          active: pathname === '/store' || pathname === '/catalog' || pathname?.startsWith('/catalog'),
        },
        {
          label: 'Izlanayotgan kitoblar',
          href: '/wanted',
          icon: Search,
          active: pathname.startsWith('/wanted'),
        },
      ],
    },
    {
      group: 'SHAXSIY KABINET',
      items: [
        {
          label: 'Mening javonim',
          href: '/cabinet?tab=my_books',
          icon: BookOpen,
          active: isLinkActive('/cabinet', 'my_books'),
        },
        {
          label: 'Almashuvlar',
          href: '/cabinet?tab=swaps',
          icon: ArrowLeftRight,
          active: isLinkActive('/cabinet', 'swaps'),
        },
        {
          label: 'Faoliyatim',
          href: '/activity',
          icon: Bell,
          active: isLinkActive('/activity'),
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
          label: "Istaklar",
          href: "/cabinet?tab=wishes",
          icon: Heart,
          active: isLinkActive("/cabinet", "wishes"),
        },
        {
          label: 'Saqlanganlar',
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
          label: 'Janrlar',
          href: '/cabinet?tab=genres',
          icon: Tags,
          active: isLinkActive('/cabinet', 'genres'),
        },
        {
          label: 'Sozlamalar',
          href: '/cabinet?tab=profile',
          icon: UserIcon,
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
          label: 'Xavfsizlik',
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



  const content = (
    <aside className="account-rail h-full w-full max-w-full flex flex-col justify-between p-4 bg-white dark:bg-[#222820] border-r border-stone-200 dark:border-stone-800 text-stone-900 dark:text-stone-100 select-none shrink-0 transition-all duration-200">
      <div className="space-y-4">
        {/* 2. Brand Header: Shaxsiy Kabinet & Collapse Toggle */}
        <div className="flex items-center justify-between px-2 pt-1 pb-1">
          <Link href="/store" aria-label="Kitto — Kitoblar" onClick={onCloseMobile} className="flex min-h-11 items-center gap-2.5 rounded-xl">
            <div className="p-1.5 rounded-xl bg-amber-600 text-white shadow-xs">
              <LogoIcon size={20} />
            </div>
            <div>
              <div className="flex items-center gap-1 font-sans text-lg font-extrabold tracking-tight">
                <span>Kitto</span>
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block mb-1" />
              </div>
              <p className="text-[10px] text-amber-700 dark:text-amber-400 font-bold uppercase tracking-wider">
                {'Kitobxonlar tarmog‘i'}
              </p>
            </div>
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
            <span>E’lon joylash</span>
          </Link>
        </div>

        {/* 4. Navigation Sections */}
        <nav className="space-y-4 pt-1">
          {navItems.map((section) => (
            <div key={section.group} className="space-y-1">
              <div className="px-3 text-[10px] font-bold tracking-wider uppercase text-stone-500 dark:text-stone-400">
                {section.group}
              </div>
              <div className="space-y-0.5">
                {section.items.map((item, itemIdx) => {
                  const Icon = item.icon;
                  const active = item.active;

                  return (
                    <Link
                      key={itemIdx}
                      href={item.href}
                      aria-current={item.active ? 'page' : undefined}
                  {...(item.href.startsWith('https://') ? {target: '_blank', rel: 'noreferrer'} : {})}
                      onClick={onCloseMobile}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        active
                          ? 'bg-amber-600 text-white dark:bg-amber-600 dark:text-white shadow-xs'
                          : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800/80 hover:text-stone-900 dark:hover:text-stone-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-current' : 'text-stone-500 dark:text-stone-400'}`} />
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
                  <div className="flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="w-3 h-3 stroke-[2.5]" />
                    <span>Shaxsiy kabinet</span>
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
                  onClick={logout}
                  className="p-1.5 rounded-lg hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-500 hover:text-red-600 transition-colors"
                  title="Chiqish"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => openAuthModal()}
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

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <div className="desktop-rail hidden lg:block fixed inset-y-0 left-0 w-64 z-30">
        {content}
      </div>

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
    <Suspense
      fallback={
        <div className={`desktop-rail hidden lg:block w-64 bg-[#F6F2E9] dark:bg-stone-900 border-r border-stone-200/90 dark:border-stone-800`} />
      }
    >
      <SidebarInner {...props} />
    </Suspense>
  );
};
