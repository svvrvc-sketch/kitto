'use client';

import {House, Plus} from 'lucide-react';
import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';

interface BottomNavProps {
  publish?: () => void;
  unreadChatCount?: number;
}

// Google Material Symbols Outlined, 24dp, weight 400. See /licenses/material-symbols.txt.
// Use the navigation item's color for both themes and the selected state.
const paths = {
  menu_book: 'M560-564v-68q33-14 67.5-21t72.5-7q26 0 51 4t49 10v64q-24-9-48.5-13.5T700-600q-38 0-73 9.5T560-564Zm0 220v-68q33-14 67.5-21t72.5-7q26 0 51 4t49 10v64q-24-9-48.5-13.5T700-380q-38 0-73 9t-67 27Zm0-110v-68q33-14 67.5-21t72.5-7q26 0 51 4t49 10v64q-24-9-48.5-13.5T700-490q-38 0-73 9.5T560-454ZM260-320q47 0 91.5 10.5T440-278v-394q-41-24-87-36t-93-12q-36 0-71.5 7T120-692v396q35-12 69.5-18t70.5-6Zm260 42q44-21 88.5-31.5T700-320q36 0 70.5 6t69.5 18v-396q-33-14-68.5-21t-71.5-7q-47 0-93 12t-87 36v394Zm-40 118q-48-38-104-59t-116-21q-42 0-82.5 11T100-198q-21 11-40.5-1T40-234v-482q0-11 5.5-21T62-752q46-24 96-36t102-12q58 0 113.5 15T480-740q51-30 106.5-45T700-800q52 0 102 12t96 36q11 5 16.5 15t5.5 21v482q0 23-19.5 35t-40.5 1q-37-20-77.5-31T700-240q-60 0-116 21t-104 59ZM280-494Z',
  chat_bubble: 'M80-80v-720q0-33 23.5-56.5T160-880h640q33 0 56.5 23.5T880-800v480q0 33-23.5 56.5T800-240H240L80-80Zm126-240h594v-480H160v525l46-45Zm-46 0v-480 480Z',
  person: 'M367-527q-47-47-47-113t47-113q47-47 113-47t113 47q47 47 47 113t-47 113q-47 47-113 47t-113-47ZM160-160v-112q0-34 17.5-62.5T224-378q62-31 126-46.5T480-440q66 0 130 15.5T736-378q29 15 46.5 43.5T800-272v112H160Zm80-80h480v-32q0-11-5.5-20T700-306q-54-27-109-40.5T480-360q-56 0-111 13.5T260-306q-9 5-14.5 14t-5.5 20v32Zm296.5-343.5Q560-607 560-640t-23.5-56.5Q513-720 480-720t-56.5 23.5Q400-673 400-640t23.5 56.5Q447-560 480-560t56.5-23.5ZM480-640Zm0 400Z',
};

function NavIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg width="24" height="24" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

const BottomNavInner: React.FC<BottomNavProps> = ({
  publish,
  unreadChatCount: propUnreadCount,
}) => {
  const pathname = usePathname();
  const chatContext = useChat();
  const { user, isAuthenticated, openAuthModal } = useAuth();

  const unreadChatCount = propUnreadCount ?? (chatContext?.totalUnreadCount || 0);

  const isCatalog = pathname?.startsWith('/catalog') || pathname?.startsWith('/book/');
  const isMessages = pathname === '/messages' || pathname?.startsWith('/messages');
  const isCabinet = pathname === '/cabinet';

  return (
    <nav className="kit-dock fixed bottom-0 left-0 right-0 z-40 sm:hidden bg-white/95 dark:bg-[#1B241D]/95 backdrop-blur-xl border-t border-black/5 dark:border-white/5 safe-bottom shadow-[0_-8px_30px_rgba(15,45,75,0.08)]">
      <div className="max-w-md mx-auto flex items-center justify-around px-2 py-2">
        <Link href="/" aria-current={pathname==='/'?'page':undefined} className="flex flex-col items-center"><House size={22}/><span>Bosh sahifa</span></Link>
        {/* 1. Do'kon / Katalog */}
        <Link
          href="/catalog" aria-current={isCatalog ? 'page' : undefined}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl transition-all ${
            isCatalog
              ? 'bg-teal-500/15 text-teal-600 dark:bg-teal-500/20 dark:text-teal-400 font-bold'
              : 'text-zinc-500 dark:text-zinc-400 hover:text-teal-600 dark:hover:text-teal-300 font-medium'
          }`}
        >
          <NavIcon name="menu_book" />
          <span className="text-[10px] tracking-tight mt-0.5">Katalog</span>
        </Link>

        <Link
          href="/add-book"
          aria-label="Kitob joylash"
          className="flex flex-col items-center"
          onClick={(event) => {
            if (publish) {
              event.preventDefault();
              publish();
            } else if (!isAuthenticated || !user) {
              event.preventDefault();
              openAuthModal("Kitob joylash uchun profilingizga kiring");
            }
          }}
        >
          <Plus className="publish-icon" aria-hidden="true" />
          <span>Joylash</span>
        </Link>
        {/* 4. Xabarlar (Suhbatlar) */}
        <Link
          href="/messages" aria-current={isMessages ? 'page' : undefined}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl transition-all relative ${
            isMessages
              ? 'bg-teal-500/15 text-teal-600 dark:bg-teal-500/20 dark:text-teal-400 font-bold'
              : 'text-zinc-500 dark:text-zinc-400 hover:text-teal-600 dark:hover:text-teal-300 font-medium'
          }`}
        >
          <div className="relative">
            <NavIcon name="chat_bubble" />
            {unreadChatCount > 0 && (
              <span className="absolute -top-1 -right-2 px-1.5 min-w-[15px] h-[15px] flex items-center justify-center rounded-full text-[8px] font-bold bg-emerald-500 text-white shadow-xs animate-pulse">
                {unreadChatCount}
              </span>
            )}
          </div>
          <span className="text-[10px] tracking-tight mt-0.5">Suhbatlar</span>
        </Link>

        {/* 5. Profil (Kabinet) */}
        <Link
          href="/cabinet" aria-current={isCabinet ? 'page' : undefined}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl transition-all relative ${
            isCabinet
              ? 'bg-teal-500/15 text-teal-600 dark:bg-teal-500/20 dark:text-teal-400 font-bold'
              : 'text-zinc-500 dark:text-zinc-400 hover:text-teal-600 dark:hover:text-teal-300 font-medium'
          }`}
        >
          <NavIcon name="person" />
          <span className="text-[10px] tracking-tight mt-0.5">Kabinet</span>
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
