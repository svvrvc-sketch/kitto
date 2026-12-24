'use client';

import { useLayer } from '@/components/useLayer';
import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  ArrowLeftRight,
  MessageSquare,
  Bookmark,
  User as UserIcon,
  Plus,
  LogOut,
  ShieldCheck,
  HelpCircle,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Compass,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { useTheme } from '@/context/ThemeContext';
import { LogoIcon } from './Logo';

export interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  standalone?: boolean;
}

const SidebarInner: React.FC<SidebarProps> = ({
  mobileOpen = false,
  onCloseMobile,
  isCollapsed = false,
  onToggleCollapse,
  standalone = false,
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
  const { user, isAuthenticated, logout, loginWithGoogle } = useAuth();
  const { totalUnreadCount } = useChat();
  const { isDark, toggleTheme } = useTheme();

  const isLinkActive = (path: string, tab?: string) => {
    if (tab) {
      return pathname === path && currentTab === tab;
    }
    return pathname === path;
  };

  const navItems = [
    {
      group: 'ASOSIY SAHIFALAR',
      items: [
        {
          label: 'Kitoblar katalogi',
          href: '/catalog',
          icon: Compass,
          active: pathname === '/catalog' || pathname?.startsWith('/catalog'),
        },
        {
          label: 'Bosh sahifa',
          href: '/',
          icon: Sparkles,
          active: pathname === '/',
        },
      ],
    },
    {
      group: 'SHAXSIY JAVON',
      items: [
        {
          label: 'Mening javonim',
          href: '/cabinet?tab=my_books',
          icon: BookOpen,
          active: isLinkActive('/cabinet', 'my_books'),
        },
        {
          label: 'Almashuvlar & Mutolaa',
          href: '/cabinet?tab=swaps',
          icon: ArrowLeftRight,
          active: isLinkActive('/cabinet', 'swaps'),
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
          label: 'Istaklar',
          href: '/wishlist',
          icon: Bookmark,
          active: isLinkActive('/wishlist'),
        },
      ],
    },
    {
      group: 'SOZLAMALAR',
      items: [
        {
          label: 'Profil sozlamalari',
          href: '/cabinet?tab=profile',
          icon: UserIcon,
          active: isLinkActive('/cabinet', 'profile'),
        },
      ],
    },
    {
      group: "QO'LLANMA & XAVFSIZLIK",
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
          label: 'Kitto haqida & Missiya',
          href: '/about',
          icon: BookOpen,
          active: pathname === '/about',
        },
      ],
    },
  ];

  // Collapsed (Slim 64px Icon Rail) Mode
  if (isCollapsed) {
    return (
      <aside className="h-full w-16 flex flex-col justify-between py-3.5 px-2 bg-[#F6F2E9] dark:bg-stone-900 border-r border-stone-200/90 dark:border-stone-800 text-stone-900 dark:text-stone-100 select-none shrink-0 transition-all duration-200 z-30">
        {/* Top: Logo & Quick Links */}
        <div className="flex flex-col items-center gap-3">
          <Link
            href="/"
            className="p-2 rounded-xl bg-amber-600 text-white shadow-xs hover:bg-amber-700 active:scale-95 transition-all"
            title="Kitto — Bosh sahifa"
          >
            <LogoIcon size={20} />
          </Link>

          <Link
            href="/catalog"
            className="p-2 rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors"
            title="Asosiy katalogga o‘tish"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <Link
            href="/add-book"
            className="p-2 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25 border border-amber-500/30 transition-colors"
            title="Kitob qo‘shish"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
          </Link>

          <div className="w-8 h-px bg-stone-200 dark:bg-stone-800 my-1" />

          {/* Navigation Icon List */}
          <nav className="flex flex-col items-center gap-1.5 w-full">
            {navItems.flatMap((sec) => sec.items).map((item, idx) => {
              const Icon = item.icon;
              const active = item.active;

              return (
                <Link
                  key={idx}
                  href={item.href}
                  className={`relative p-2.5 rounded-xl transition-all ${
                    active
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:bg-stone-200/60 dark:hover:bg-stone-800/80 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                  title={item.label}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.badge && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-stone-900 animate-pulse" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom: User Avatar & Expand Toggle */}
        <div className="flex flex-col items-center gap-2 pt-2 border-t border-stone-200/80 dark:border-stone-800">
          {isAuthenticated && user ? (
            <Link
              href="/cabinet"
              className="relative rounded-full ring-2 ring-stone-200 dark:ring-stone-700 hover:ring-amber-500 transition-all"
              title={`${user.name || 'Kitobxon'} — Shaxsiy kabinet`}
            >
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name || 'Kitobxon'}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-amber-600 text-white font-bold text-xs flex items-center justify-center">
                  {(user.name || 'K').charAt(0).toUpperCase()}
                </div>
              )}
            </Link>
          ) : (
            <button
              onClick={() => loginWithGoogle()}
              className="p-2 rounded-xl text-amber-600 hover:bg-amber-500/10 transition-colors"
              title="Google orqali kirish"
            >
              <UserIcon className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-500 dark:text-stone-400 hover:text-amber-500 transition-colors"
            title="Mavzuni almashtirish"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              className="p-2 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-500 dark:text-stone-400 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
              title="Menyuni kengaytirish (Yozuvlar bilan ko‘rish)"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>
    );
  }

  // Expanded (Full 256px) Mode
  const content = (
    <aside className="account-rail h-full w-full max-w-full flex flex-col justify-between p-4 bg-white dark:bg-[#222820] border-r border-stone-200 dark:border-stone-800 text-stone-900 dark:text-stone-100 select-none shrink-0 transition-all duration-200">
      <div className="space-y-4">
        {/* 1. Quick Switcher Button */}
        {pathname?.startsWith('/cabinet') ? (
          <Link
            href="/catalog"
            onClick={onCloseMobile}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/15 dark:bg-amber-950/30 dark:hover:bg-amber-950/40 text-amber-900 dark:text-amber-300 font-semibold text-xs border border-amber-500/20 transition-all group"
            title="Kitoblar katalogiga o'tish"
          >
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-amber-600 dark:text-amber-400 group-hover:rotate-45 transition-transform" />
              <span>Kitoblar katalogi</span>
            </div>
            <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">&rarr;</span>
          </Link>
        ) : (
          <Link
            href="/cabinet"
            onClick={onCloseMobile}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-stone-200/70 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700/80 text-stone-800 dark:text-stone-100 font-semibold text-xs border border-stone-300/50 dark:border-stone-700 transition-all group"
            title="Shaxsiy kabinetga o'tish"
          >
            <div className="flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-amber-600 dark:text-amber-400 group-hover:scale-105 transition-transform" />
              <span>Shaxsiy kabinetim</span>
            </div>
            <span className="text-[10px] text-stone-500 dark:text-stone-400 font-medium">&rarr;</span>
          </Link>
        )}

        {/* 2. Brand Header: Shaxsiy Kabinet & Collapse Toggle */}
        <div className="flex items-center justify-between px-2 pt-1 pb-1">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-xl bg-amber-600 text-white shadow-xs">
              <LogoIcon size={20} />
            </div>
            <div>
              <div className="flex items-center gap-1 font-sans text-lg font-extrabold tracking-tight">
                <span>Kitto</span>
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block mb-1" />
              </div>
              <p className="text-[10px] text-amber-700 dark:text-amber-400 font-bold uppercase tracking-wider">
                {pathname?.startsWith('/cabinet') ? 'Shaxsiy Kabinet' : 'Kitobxon Tarmog‘i'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {onToggleCollapse && (
              <button
                onClick={onToggleCollapse}
                className="hidden lg:flex p-1.5 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition-colors"
                title="Menyuni ixchamlash (faqat iconlar)"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}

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
        <nav className="space-y-4 pt-1">
          {navItems.map((section, idx) => (
            <div key={idx} className="space-y-1">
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
                  <img
                    src={user.avatar}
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
                    <span>Ishonchli kitobxon</span>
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
              onClick={() => loginWithGoogle()}
              className="flex-1 py-2.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-xs"
            >
              <span>Google orqali kirish</span>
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

  if (standalone) {
    return content;
  }

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <div className="hidden lg:block fixed inset-y-0 left-0 w-64 z-30">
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
        <div className={`hidden lg:block ${props.isCollapsed ? 'w-16' : 'w-64'} bg-[#F6F2E9] dark:bg-stone-900 border-r border-stone-200/90 dark:border-stone-800`} />
      }
    >
      <SidebarInner {...props} />
    </Suspense>
  );
};
