'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Moon,
  Sun,
  User as UserIcon,
  LogOut,
  ChevronDown,
  Shield,
  BookOpen,
  MessageSquare,
  Bookmark,
  Plus,
  ArrowLeftRight,
  ShieldCheck,
} from 'lucide-react';
import { AppTab } from '@/types/book';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useTheme } from '@/context/ThemeContext';
import { Logo } from './Logo';

interface HeaderProps {
  darkMode?: boolean;
  onToggleTheme?: () => void;
  currentTab?: AppTab;
  onSelectTab?: (tab: AppTab) => void;
  myListingsCount?: number;
  unreadChatCount?: number;
  onOpenSupport?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  darkMode,
  onToggleTheme,
  myListingsCount = 0,
  unreadChatCount = 0,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isAdmin, openAuthModal, loginWithGoogle, logout } = useAuth();
  const { showToast } = useToast();
  const { isDark: globalIsDark, toggleTheme: globalToggleTheme } = useTheme();

  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!showProfileMenu) return;
    function dismiss(e: Event) {
      if (!menu.current?.contains(e.target as Node)) setShowProfileMenu(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      setShowProfileMenu(false);
      menu.current?.querySelector('button')?.focus();
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [showProfileMenu]);

  const isDark = darkMode !== undefined ? darkMode : globalIsDark;
  const toggleTheme = onToggleTheme || globalToggleTheme;

  const isHomeActive = pathname === '/';
  const isCatalogActive = pathname === '/catalog' || pathname?.startsWith('/catalog');
  const isHowItWorksActive = pathname === '/how-it-works';
  const isSafetyActive = pathname === '/safety';

  const handleLogout = () => {
    logout();
    setShowProfileMenu(false);
    showToast('Tizimdan muvaffaqiyatli chiqdingiz', 'info');
  };

  const handleAddBookClick = () => {
    if (!isAuthenticated || !user) {
      openAuthModal('Kitob joylash uchun profilingizga kiring');
      return;
    }
    router.push('/add-book');
  };

  const handleGoogleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch {
      openAuthModal('Google orqali kirishda xatolik yuz berdi');
    }
  };

  return (
    <>
      <header className="kit-header sticky top-0 z-30 w-full bg-[#FFFFFF]/90 dark:bg-stone-900/90 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* 1. Left: Brand */}
          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            <Link
              href="/"
              className="cursor-pointer group text-left focus:outline-none"
            >
              <Logo showTagline={false} />
            </Link>
          </div>

          {/* 2. Center: Store Navigation Links */}
          <nav className="hidden xl:flex items-center gap-1.5 text-xs font-semibold">
            <Link
              href="/"
              className={`px-3.5 py-2 rounded-xl transition-all ${
                isHomeActive
                  ? 'bg-teal-500/15 text-teal-600 dark:text-teal-400 font-bold border border-teal-500/30'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800/60 font-medium'
              }`}
            >
              Bosh sahifa
            </Link>
            <Link
              href="/catalog"
              className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                isCatalogActive
                  ? 'bg-teal-700 text-white font-bold shadow-xs'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800/60 font-medium'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Katalog</span>
            </Link>
            <Link href="/wishlist" aria-current={pathname === '/wishlist' ? 'page' : undefined}
              className="px-3 py-2 rounded-xl font-semibold aria-[current=page]:bg-teal-500/15">
              Istaklar
            </Link>
            <Link
              href="/how-it-works"
              className={`px-3.5 py-2 rounded-xl transition-all ${
                isHowItWorksActive
                  ? 'bg-teal-500/15 text-teal-600 dark:text-teal-400 font-bold border border-teal-500/30'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800/60 font-medium'
              }`}
            >
              Qo‘llanma
            </Link>
            <Link
              href="/safety"
              className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                isSafetyActive
                  ? 'bg-teal-500/15 text-teal-600 dark:text-teal-400 font-bold border border-teal-500/30'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800/60 font-medium'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Xavfsizlik</span>
            </Link>
          </nav>

          {/* 3. Right: Actions & User Account */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* + Kitob joylash button (Desktop/Tablet only) */}
            <button
              onClick={handleAddBookClick}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-700 active:scale-95 text-white text-xs font-bold shadow-xs transition-all"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Kitob joylash</span>
            </button>

            {/* If Logged In: Chat Icon + Cabinet Profile Dropdown */}
            {isAuthenticated && user ? (
              <>
                {/* Chat notifications */}
                <Link
                  href="/messages"
                  className="relative p-2 rounded-xl border border-stone-200/80 dark:border-stone-800 bg-white/80 dark:bg-stone-800/80 hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 transition-all shadow-2xs"
                  title="Suhbatlar"
                >
                  <MessageSquare className="w-4 h-4" />
                  {unreadChatCount > 0 && (
                    <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-600 text-white animate-pulse">
                      {unreadChatCount}
                    </span>
                  )}
                </Link>

                {/* User Cabinet Pill & Dropdown */}
                <div ref={menu} className="relative">
                  <button
                    aria-expanded={showProfileMenu}
                    aria-controls={showProfileMenu ? 'kit-profile-links' : undefined}
                    onKeyDown={e => {
                      if (e.key !== 'ArrowDown') return;
                      e.preventDefault();
                      setShowProfileMenu(true);
                      requestAnimationFrame(() => menu.current?.querySelector<HTMLElement>('#kit-profile-links a')?.focus());
                    }}
                    aria-label="Profil menyusi"
                    id="user-profile-menu-btn"
                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                    className="flex items-center gap-2 p-1 sm:p-1.5 sm:pr-3 rounded-xl border border-stone-200/90 dark:border-stone-800 bg-white/90 dark:bg-stone-800/90 hover:border-stone-400 dark:hover:border-stone-700 transition-all text-xs font-semibold shadow-2xs group"
                  >
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.name || 'Kitobxon'}
                        className="w-7 h-7 rounded-full object-cover border border-stone-200 dark:border-stone-700 shrink-0"
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-teal-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {(user.name || 'K').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className="hidden sm:inline max-w-[100px] truncate text-stone-800 dark:text-stone-200">
                      {user.name || 'Kitobxon'}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-stone-400 group-hover:text-stone-600 dark:group-hover:text-stone-200 transition-transform" />
                  </button>

                  {/* Dropdown Menu */}
                  {showProfileMenu && (
                    <div
                      id="kit-profile-links" className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-5rem)] max-h-[70dvh] overflow-y-auto rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-xl p-2 z-50 animate-in fade-in duration-150"

                    >
                      <div className="p-2.5 border-b border-stone-100 dark:border-stone-800">
                        <div className="font-sans font-bold text-xs text-stone-900 dark:text-stone-100 truncate">
                          {user.name || 'Kitobxon'}
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate mt-0.5">
                          {user.email || user.contact || ''}
                        </div>
                      </div>

                      <div className="py-1 space-y-0.5">
                        <Link
                          href="/cabinet"
                          onClick={() => setShowProfileMenu(false)}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 font-semibold flex items-center justify-between"
                        >
                          <span className="flex items-center gap-2">
                            <UserIcon className="w-3.5 h-3.5 text-teal-600" />
                            <span>Shaxsiy kabinetim</span>
                          </span>
                          <span className="text-[10px] text-stone-400">&rarr;</span>
                        </Link>

                        <Link
                          href="/cabinet?tab=my_books"
                          onClick={() => setShowProfileMenu(false)}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium flex items-center justify-between"
                        >
                          <span className="flex items-center gap-2">
                            <BookOpen className="w-3.5 h-3.5 text-stone-500" />
                            <span>Mening javonim</span>
                          </span>
                          {myListingsCount > 0 && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-stone-100 dark:bg-stone-800 rounded-full">
                              {myListingsCount}
                            </span>
                          )}
                        </Link>

                        <Link
                          href="/cabinet?tab=swaps"
                          onClick={() => setShowProfileMenu(false)}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium flex items-center justify-between"
                        >
                          <span className="flex items-center gap-2">
                            <ArrowLeftRight className="w-3.5 h-3.5 text-stone-500" />
                            <span>Almashuvlarim</span>
                          </span>
                        </Link>

                        <Link
                          href="/wishlist"
                          onClick={() => setShowProfileMenu(false)}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium flex items-center justify-between"
                        >
                          <span className="flex items-center gap-2">
                            <Bookmark className="w-3.5 h-3.5 text-stone-500" />
                            <span>Istaklar</span>
                          </span>
                          {!!user?.wishlistBooks?.length && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-teal-500 text-white rounded-full">
                              {user.wishlistBooks.length}
                            </span>
                          )}
                        </Link>

                        {isAdmin && (
                          <Link
                            href="/admin"
                            onClick={() => setShowProfileMenu(false)}
                            className="w-full text-left px-3 py-2 rounded-xl text-xs text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 font-semibold flex items-center gap-2"
                          >
                            <Shield className="w-3.5 h-3.5" />
                            <span>Admin boshqaruvi</span>
                          </Link>
                        )}
                      </div>

                      <div className="pt-1 border-t border-stone-100 dark:border-stone-800">
                        <button
                          onClick={handleLogout}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 font-semibold flex items-center gap-2"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Tizimdan chiqish</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* If Guest: Google Login Button */
              <button
                id="header-google-login-btn"
                onClick={handleGoogleLogin}
                className="flex items-center gap-2 py-2 px-3.5 rounded-xl bg-teal-700 hover:bg-teal-700 active:scale-95 text-white font-semibold text-xs shadow-xs transition-all"
              >
                <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Kirish</span>
              </button>
            )}

            {/* Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-stone-200/80 dark:border-stone-800 bg-white/60 dark:bg-stone-800/60 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors shadow-2xs shrink-0"
              title={isDark ? "Yorug‘ rejim" : "Qorong‘i rejim"}
            >
              {isDark ? <Sun className="w-4 h-4 text-teal-400" /> : <Moon className="w-4 h-4" />}
            </button>


          </div>
        </div>
        <nav className="hidden sm:flex xl:hidden items-center justify-center gap-7 pb-3 text-xs font-bold" aria-label="Bo‘limlar">
          <Link href="/">Bosh sahifa</Link><Link href="/catalog">Katalog</Link>
          <Link href="/wishlist" aria-current={pathname === '/wishlist' ? 'page' : undefined}>Istaklar</Link>
          <Link href="/how-it-works">Qo‘llanma</Link><Link href="/safety">Xavfsizlik</Link>
        </nav>
      </header>
    </>
  );
};
