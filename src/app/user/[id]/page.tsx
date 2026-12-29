'use client';

import { BackLink } from "@/components/BackLink";
import { KittoImage } from '@/components/KittoImage';
import { exchangeable, listingNames, priceLabel } from '@/lib/listings';
import { useToast } from '@/context/ToastContext';
import { Trust, shareProfile } from '@/components/Trust';
import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  MessageCircle,
  MapPin,
  BookOpen,
  ArrowLeftRight,
  Bookmark, Share2, Star,
  } from 'lucide-react';
import { profilesService, booksService } from '@/services/db';
import { UserProfile } from '@/types/auth';
import { Book } from '@/types/book';
import { ProfileGenres } from '@/components/ProfileGenres';
import { profileRegion } from '@/lib/regions';
import styles from './profile.module.css'
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { SwapRequestModal } from '@/components/exchange/SwapRequestModal';
import { BottomNav } from '@/components/BottomNav';
import { LogoIcon } from '@/components/Logo';

function UserProfileContent() {
  const params = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const userId = params?.id as string;

  const { user: currentUser } = useAuth();
  const { startConversation, threads } = useChat();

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
          setProfile(p ?? null);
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
    const recent = threads.find(t => t.ownerId === userId || t.initiatorId === userId);
    if (recent) {
      router.push('/messages?thread=' + encodeURIComponent(recent.id));
      return;
    }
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
  const displayCity = profileRegion(profile?.city || userBooks[0]?.city);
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

          <section className="identity reader-card" aria-labelledby="reader-name">
            <div className="reader-heading">
              <div className="reader-picture">
                {displayAvatar ? <KittoImage width={192} height={192} src={displayAvatar} alt="" /> : displayName.charAt(0).toUpperCase()}
              </div>
              <h1 id="reader-name">{displayName}{isSelf && ' (siz)'}</h1>
              {displayCity && <p><MapPin size={14} aria-hidden />{displayCity}</p>}
              <div className="reader-actions">
                {isSelf ? <Link href="/cabinet"><BookOpen size={21}/>Kabinetim</Link> :
                  <button type="button" onClick={handleDirectMessage}><MessageCircle size={21}/>Xabar yozish</button>}
                <button type="button" onClick={() => shareProfile(userId, true, showToast)}><Share2 size={21}/>Ulashish</button>
                <Trust key={userId} target={userId} actionLabel="Yana" hasShareButton />
              </div>
            </div>
            {(genres.length > 0 || wishlist.length > 0) && (
              <dl className="reader-details">
                {genres.length > 0 && <ProfileGenres genres={genres} />}
                {wishlist.length > 0 && <div><dt><Bookmark size={18}/>Izlayotgan kitoblari</dt><dd>{wishlist.join(' · ')}</dd></div>}
              </dl>
            )}
            <div className="reader-totals">
              <a href="#reader-shelf"><strong><BookOpen size={17}/>{activeBooks.length}</strong>Faol kitoblar</a>
              <div><strong><ArrowLeftRight size={17}/>{swappedCount}</strong>Almashilgan</div>
              <div><strong><Star size={17}/>{profile?.trustScore ?? 1} ball</strong>Ishonch</div>
            </div>
          </section>

          {/* User Bookshelf Section */}
          <div id="reader-shelf" className={styles.shelf}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-sans text-lg font-bold">
                  Kitob javoni
                </h2>

              </div>
            </div>

            {activeBooks.length > 0 ? (
              <div className={styles.grid}>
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
                        <h3 className="font-sans text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100 line-clamp-2 min-h-[2lh] group-hover:text-[var(--accent)]">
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
                          className="w-full py-1.5 px-3 rounded-xl bg-[#245740] hover:bg-amber-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-95"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          <span>Almashish</span>
                        </button>
                        ) : (
                          <Link href={`/book/${book.id}`} className="flex flex-col gap-2 text-center text-xs font-semibold">
                            {book.swapTerm && priceLabel(book.swapTerm.type, book.swapTerm.priceUZS)}
                            <span className={styles.action}>Ko‘rish</span>
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="kit-no-results">
                <BookOpen aria-hidden />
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
