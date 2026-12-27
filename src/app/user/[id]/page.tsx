'use client';

import { BackLink } from "@/components/BackLink";
import { KittoImage } from '@/components/KittoImage';
import { exchangeable, listingNames, priceLabel } from '@/lib/listings';
import { Trust } from '@/components/Trust';
import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  MessageCircle,
  MapPin,
  BookOpen,
  ArrowLeftRight,
  Bookmark,
  } from 'lucide-react';
import { profilesService, booksService } from '@/services/db';
import { UserProfile } from '@/types/auth';
import { Book } from '@/types/book';
import { normalizeRegionName } from '@/lib/regions';
import styles from './profile.module.css'
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { SwapRequestModal } from '@/components/exchange/SwapRequestModal';
import { BottomNav } from '@/components/BottomNav';
import { LogoIcon } from '@/components/Logo';

function UserProfileContent() {
  const params = useParams();
  const router = useRouter();
  const userId = params?.id as string;

  const { user: currentUser } = useAuth();
  const { startConversation } = useChat();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userBooks, setUserBooks] = useState<Book[]>([]);
  const [allBooks, setAllBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  // Swap modal
  const [isSwapModalOpen, setIsSwapModalOpen] = useState(false);
  const [selectedTargetBook, setSelectedTargetBook] = useState<Book | null>(null);

  useEffect(() => {
    let isMounted = true;
    if (userId) {
      setLoading(true);
      Promise.all([
        profilesService.getProfile(userId),
        booksService.getBooks(),
      ])
        .then(([p, books]) => {
          if (!isMounted) return;
          if (p) setProfile(p);
          setAllBooks(books);
          const uBooks = books.filter((b) => b.ownerId === userId);
          setUserBooks(uBooks);
        })
        .catch((err) => {
          console.warn('Error fetching user profile:', err);
        })
        .finally(() => {
          if (isMounted) setLoading(false);
        });
    }
    return () => {
      isMounted = false;
    };
  }, [userId]);

  const activeBooks = userBooks.filter((b) => b.status === 'active' || (b.status as string) === 'available');
  const swappedCount = userBooks.filter((b) => b.status === 'swapped' || Boolean(b.isCompleted)).length;
  const isSelf = currentUser?.id === userId;

  const handleStartSwap = (book: Book) => {
    setSelectedTargetBook(book);
    setIsSwapModalOpen(true);
  };

  const handleDirectMessage = () => {
    if (activeBooks.length > 0) {
      const threadId = startConversation(activeBooks[0]);
      router.push(`/messages?thread=${threadId}`);
    } else {
      router.push('/messages');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F2E9] dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-pulse font-sans text-lg text-stone-600">Foydalanuvchi profili yuklanmoqda...</div>
      </div>
    );
  }

  const displayName = profile?.name || userBooks[0]?.ownerName || 'Kitobxon';
  const displayCity = profile?.city || userBooks[0]?.city || 'O‘zbekiston';
  const displayAvatar = profile?.avatar || profile?.avatar_url;
  const wishlist = profile?.wishlistBooks || userBooks[0]?.ownerWishlist || [];
  const genres = profile?.favoriteGenres || userBooks[0]?.ownerFavoriteGenres || [];

  return (
    <div className="min-h-screen bg-[#F6F2E9] dark:bg-stone-950 text-stone-900 dark:text-stone-100 flex flex-col">
      {/* Clean Store Header */}
      <header className="sticky top-0 z-30 w-full bg-[#F6F2E9]/90 dark:bg-stone-900/90 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="p-1.5 rounded-xl bg-amber-600 text-white shadow-xs">
                <LogoIcon size={20} />
              </div>
              <span className="font-sans text-lg font-bold">Kitto</span>
            </Link>
            <span className="text-stone-300 dark:text-stone-700">/</span>
            <BackLink fallback="/catalog" />
          </div>

          <div className="flex items-center gap-2">
            {currentUser ? (
              <Link
                href="/cabinet"
                className="px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-xs font-semibold"
              >
                Kabinetim
              </Link>
            ) : (
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-95 text-white text-xs font-semibold"
              >
                Kirish
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-col flex-1 min-h-screen">
        {/* Content Pane */}
        <main className="guide member flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">

          <section className={styles.card} aria-labelledby="reader-name">
            <div className={styles.top}>
              <div className={styles.person}>
                <div className={styles.avatar}>
                  {displayAvatar ? (
                    <KittoImage width={72} height={72} src={displayAvatar} alt="" />
                  ) : displayName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h1 id="reader-name">{displayName}{isSelf && ' (siz)'}</h1>
                  <p><MapPin size={15}/>{normalizeRegionName(displayCity)}</p>
                </div>
                <Trust key={userId} target={userId} />
              </div>
              {!isSelf && (
                <button type="button" onClick={handleDirectMessage}>
                  <MessageCircle size={17}/> Xabar yozish
                </button>
              )}
            </div>
            <dl className={styles.stats}>
              <div><dt>Faol kitoblar</dt><dd>{activeBooks.length}</dd></div>
              <div><dt>Almashilgan</dt><dd>{swappedCount}</dd></div>
              <div><dt>Ishonch</dt><dd>{profile?.trustScore ?? 1} ball</dd></div>
            </dl>

          </section>

          {/* Wishlist Section (What this owner wants!) */}
          {wishlist.length > 0 && (
            <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 space-y-3">
              <div className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h2 className="font-sans text-base font-bold">
                  Izlayotgan kitoblari
                </h2>
              </div>
              <p className="text-xs text-stone-500">
                Ushbu kitoblardan biri sizda boʻlsa, almashish ehtimoli ancha yuqori boʻladi!
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {wishlist.map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border border-amber-200/80 dark:border-amber-900/50"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                    <span>{item}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Favorite Genres Section */}
          {genres.length > 0 && (
            <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 space-y-2">
              <h2 className="font-sans text-sm font-bold text-stone-700 dark:text-stone-300">
                Sevimli janrlar
              </h2>
              <div className="flex flex-wrap gap-2">
                {genres.map((g, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-stone-100 dark:bg-zinc-800 text-stone-600 dark:text-stone-300"
                  >
                    {g}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* User Bookshelf Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-sans text-lg font-bold">
                  Kitob javoni
                </h2>

              </div>
            </div>

            {activeBooks.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {activeBooks.map((book) => (
                  <div
                    key={book.id}
                    className="min-w-0 bg-white dark:bg-zinc-900 rounded-2xl border border-stone-200/80 dark:border-zinc-800 p-3 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <Link href={`/book/${book.id}`} className="block relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-stone-100 dark:bg-zinc-800 mb-2.5 border border-stone-200/60 dark:border-zinc-700 shadow-2xs">
                        {book.coverUrl ? (
                          <KittoImage sizes="(max-width: 639px) 46vw, (max-width: 1080px) 30vw, 270px"
                            src={book.coverUrl}
                            alt={book.title}
                            className="w-full h-full object-cover transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-stone-400">
                            <BookOpen className="w-8 h-8" />
                          </div>
                        )}
                        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold bg-black/70 text-white backdrop-blur-xs">
                          {book.swapTerm?.type ? listingNames[book.swapTerm.type] : 'Kitob'}
                        </div>
                      </Link>

                      <Link href={`/book/${book.id}`} className="block">
                        <h3 className="font-sans text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100 truncate group-hover:text-amber-700 dark:group-hover:text-amber-400">
                          {book.title}
                        </h3>
                        <p className="text-[11px] text-stone-500 dark:text-zinc-400 truncate mt-0.5">
                          {book.author}
                        </p>
                      </Link>
                    </div>

                    {!isSelf && (
                      <div className="mt-3 pt-2.5 border-t border-stone-100 dark:border-zinc-800">
                        {exchangeable(book) ? (
                        <button
                          onClick={() => handleStartSwap(book)}
                          className="w-full py-1.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-95"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          <span>Almashish</span>
                        </button>
                        ) : (
                          <Link href={`/book/${book.id}`} className="flex flex-col gap-2 text-center text-xs font-semibold">
                            {book.swapTerm && priceLabel(book.swapTerm.type, book.swapTerm.priceUZS)}
                            <span className="rounded-xl bg-amber-600 py-2 text-white">Ko‘rish</span>
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 text-center text-stone-400">
                <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-40" />
                <p className="text-xs">Ushbu foydalanuvchida hozircha faol kitoblar yoʻq.</p>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Swap Request Modal */}
      {selectedTargetBook && (
        <SwapRequestModal
          isOpen={isSwapModalOpen}
          targetBook={selectedTargetBook}
          allBooks={allBooks}
          onClose={() => setIsSwapModalOpen(false)}
          onSwapSubmitted={(txnId, threadId) => {
            router.push(`/messages?thread=${threadId}`);
          }}
        />
      )}
      {/* Mobile Bottom Nav */}
      <BottomNav />
    </div>
  );
}

export default function UserProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F2E9] dark:bg-zinc-950 flex items-center justify-center">
          <div className="animate-pulse font-sans text-lg text-stone-600">Yuklanmoqda...</div>
        </div>
      }
    >
      <UserProfileContent />
    </Suspense>
  );
}
