"use client";

import { KittoImage } from '@/components/KittoImage';
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Bell,
  Heart,
  Moon,
  Sun,
  User as UserIcon,
  LogOut,
  ChevronDown,
  Shield,
  MessageSquare,
  Plus,
  ArrowLeftRight,
  ShoppingBag,
  Search,
} from "lucide-react";
import { AppTab } from "@/types/book";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useTheme } from "@/context/ThemeContext";
import { useChat } from "@/context/ChatContext";
import { CatalogMenu } from "./Market";
import { Logo } from "./Logo";

interface HeaderProps {
  hideLogin?: boolean;
  showSearch?: boolean;
  publish?: () => void;
  publishLabel?: string;
  darkMode?: boolean;
  onToggleTheme?: () => void;
  currentTab?: AppTab;
  onSelectTab?: (tab: AppTab) => void;
  myListingsCount?: number;
  unreadChatCount?: number;
  onOpenSupport?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  hideLogin = false,
  showSearch = false,
  publish,
  publishLabel = "Kitob joylash",
  darkMode,
  onToggleTheme,
  myListingsCount = 0,
  unreadChatCount: suppliedCount,
}) => {
  const router = useRouter();
  const { totalUnreadCount } = useChat();
  const unreadChatCount = suppliedCount ?? totalUnreadCount;
  const pathname = usePathname();
  const { user, isAuthenticated, isAdmin, openAuthModal, logout } = useAuth();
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
      if (e.key !== "Escape") return;
      setShowProfileMenu(false);
      menu.current?.querySelector("button")?.focus();
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [showProfileMenu]);

  const isDark = darkMode !== undefined ? darkMode : globalIsDark;
  const toggleTheme = onToggleTheme || globalToggleTheme;

  const handleLogout = () => {
    logout();
    setShowProfileMenu(false);
    showToast("Tizimdan muvaffaqiyatli chiqdingiz", "info");
  };

  const handleAddBookClick = () => {
    if (!isAuthenticated || !user) {
      openAuthModal("Kitob joylash uchun profilingizga kiring");
      return;
    }
    router.push("/add-book");
  };

  return (
    <>
      <header className="kit-header unified">
        <div className="market-row">
          <Link href="/" aria-label="Kitto" className="brand">
            <Logo showTagline={false} />
          </Link>
          {pathname === "/" ? (
            <CatalogMenu />
          ) : (
            <Link
              className="market-menu"
              href="/catalog"
              aria-current={
                pathname.startsWith("/catalog") ? "page" : undefined
              }
            >
              Katalog
            </Link>
          )}
          {showSearch && (
            <form action="/catalog" role="search">
              <input
                type="search"
                name="q"
                maxLength={100}
                aria-label="Kitob qidirish"
                placeholder="Kitob, muallif yoki janr"
                required
              />
              <button aria-label="Qidirish">
                <Search size={19} />
              </button>
            </form>
          )}
          <div className="site-actions">
            <Link href="/wishlist" title="Istaklar" aria-label="Istaklar">
              <Heart size={19} />
              <span>Istaklar</span>
            </Link>
            <Link href="/cart" title="Savat" aria-label="Savat">
              <ShoppingBag size={19} />
              <span>Savat</span>
            </Link>
            {isAuthenticated && user ? (
              <>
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

                <div ref={menu} className="relative">
                  <button
                    aria-expanded={showProfileMenu}
                    aria-controls={
                      showProfileMenu ? "kit-profile-links" : undefined
                    }
                    onKeyDown={(e) => {
                      if (e.key !== "ArrowDown") return;
                      e.preventDefault();
                      setShowProfileMenu(true);
                      requestAnimationFrame(() =>
                        menu.current
                          ?.querySelector<HTMLElement>("#kit-profile-links a")
                          ?.focus(),
                      );
                    }}
                    aria-label="Profil menyusi"
                    id="user-profile-menu-btn"
                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                    className="flex items-center gap-2 p-1 sm:p-1.5 sm:pr-3 rounded-xl border border-stone-200/90 dark:border-stone-800 bg-white/90 dark:bg-stone-800/90 hover:border-stone-400 dark:hover:border-stone-700 transition-all text-xs font-semibold shadow-2xs group"
                  >
                    {user.avatar ? (
                      <KittoImage width={80} height={80}
                        src={user.avatar}
                        alt={user.name || "Kitobxon"}
                        className="w-7 h-7 rounded-full object-cover border border-stone-200 dark:border-stone-700 shrink-0"
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-teal-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {(user.name || "K").charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className="hidden sm:inline max-w-[100px] truncate text-stone-800 dark:text-stone-200">
                      {user.name || "Kitobxon"}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-stone-400 group-hover:text-stone-600 dark:group-hover:text-stone-200 transition-transform" />
                  </button>

                  {/* Dropdown Menu */}
                  {showProfileMenu && (
                    <div
                      id="kit-profile-links"
                      className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-5rem)] max-h-[70dvh] overflow-y-auto rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-xl p-2 z-50 animate-in fade-in duration-150"
                    >
                      <div className="p-2.5 border-b border-stone-100 dark:border-stone-800">
                        <div className="font-sans font-bold text-xs text-stone-900 dark:text-stone-100 truncate">
                          {user.name || "Kitobxon"}
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate mt-0.5">
                          {user.email || user.contact || ""}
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
                          href="/activity"
                          onClick={() => setShowProfileMenu(false)}
                          className="flex items-center gap-2 px-3 py-2 text-xs rounded-xl"
                        >
                          <Bell size={14} />
                          Faoliyat va bildirishnomalar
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
            ) : !hideLogin && (
              <button
                id="header-login-btn"
                onClick={() => openAuthModal()}
              >
                <UserIcon size={17}/><span>Kirish</span>
              </button>
            )}

            {pathname !== "/add-book" && (
              <button
                className="publish"
                title={publishLabel}
                aria-label={publishLabel}
                onClick={publish || handleAddBookClick}
              >
                <Plus size={18} />
                <span>{publishLabel}</span>
              </button>
            )}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-stone-200/80 dark:border-stone-800 bg-white/60 dark:bg-stone-800/60 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors shadow-2xs shrink-0"
              title={isDark ? "Yorug‘ rejim" : "Qorong‘i rejim"}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-teal-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>
    </>
  );
};
