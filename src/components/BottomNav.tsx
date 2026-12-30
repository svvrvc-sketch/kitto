'use client';

import { Bookmark, House, MessageCircle, Plus } from 'lucide-react';
import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';

interface BottomNavProps {
  publish?: () => void;
  unreadChatCount?: number;
}

const BottomNavInner: React.FC<BottomNavProps> = ({
  publish,
  unreadChatCount: propUnreadCount,
}) => {
  const pathname = usePathname();
  const chatContext = useChat();
  const { user, isAuthenticated, openAuthModal } = useAuth();

  const unreadChatCount = propUnreadCount ?? (chatContext?.totalUnreadCount || 0);

  const isHome = pathname === "/" || pathname?.startsWith('/catalog') || pathname?.startsWith('/book/');
  const isMessages = pathname === '/messages' || pathname?.startsWith('/messages');
  const isCabinet = pathname === '/cabinet';

  return (
    <nav aria-label="Asosiy menyu" className="kit-dock fixed bottom-0 left-0 right-0 z-40 sm:hidden border-t dark:border-white/10">
      <div className="max-w-md mx-auto">
        <Link href="/" aria-current={isHome ? 'page' : undefined}>
          <House aria-hidden="true" />
          <span>Bosh sahifa</span>
        </Link>
        <Link href="/wishlist" aria-current={pathname === '/wishlist' ? 'page' : undefined}>
          <Bookmark aria-hidden="true" />
          <span>Saqlanganlar</span>
        </Link>

        <Link
          href="/add-book"
          aria-label="E’lon joylash"
          aria-current={pathname === "/add-book" ? "page" : undefined}
          onClick={(event) => {
            if (publish) {
              event.preventDefault();
              publish();
            } else if (!isAuthenticated || !user) {
              event.preventDefault();
              openAuthModal("E’lon joylash uchun profilingizga kiring");
            }
          }}
        >
          <Plus className="publish-icon" aria-hidden="true" />
          <span>Joylash</span>
        </Link>
        <Link href="/messages" aria-current={isMessages ? 'page' : undefined}>
          <div className="relative">
            <MessageCircle aria-hidden="true" />
            {unreadChatCount > 0 && (
              <span className="kit-count" aria-label={unreadChatCount + " ta o‘qilmagan xabar"}>
                {unreadChatCount > 99 ? '99+' : unreadChatCount}
              </span>
            )}
          </div>
          <span>Suhbatlar</span>
        </Link>
        <Link href="/cabinet" aria-current={isCabinet ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="7" r="4" />
            <path d="M4 21a8 7 0 0 1 16 0Z" />
          </svg>
          <span>Kabinet</span>
        </Link>
      </div>
    </nav>
  );
};

export const BottomNav: React.FC<BottomNavProps> = (props) => {
  return (
    <Suspense fallback={null}>
      <BottomNavInner {...props} />
    </Suspense>
  );
};
