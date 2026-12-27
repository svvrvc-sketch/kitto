'use client';

import { KittoImage } from '@/components/KittoImage';
import { priced, listingNames, priceLabel } from '@/lib/listings';
import React, { useState, useEffect } from 'react';
import { Book } from '@/types/book';
import { Bookmark, Trash2, RefreshCw, MapPin, BookOpen, Clock, ShieldCheck, ArrowLeftRight, Gift } from 'lucide-react';
import { calculateDistanceKm, formatDistance, bookAddress, bookCoordinates } from '@/lib/geo-utils';
import { formatBookCondition } from '@/lib/book-constants';

interface BookCardProps {
  book: Book;
  onClick: (book: Book) => void;
  onToggleSave?: (bookId: string, e: React.MouseEvent) => void;
  isSaved?: boolean;
  isMyListing?: boolean;
  onToggleStatus?: (bookId: string, e: React.MouseEvent) => void;
  onDeleteBook?: (bookId: string, e: React.MouseEvent) => void;
  userCoordinates?: { lat: number; lng: number } | null;
  onOpenUserProfile?: (userId: string, e: React.MouseEvent) => void;
  onOpenSwapModal?: (book: Book) => void;
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  onClick,
  onToggleSave,
  isSaved = false,
  isMyListing = false,
  onToggleStatus,
  onDeleteBook,
  userCoordinates = null,
  onOpenUserProfile,
  onOpenSwapModal,
}) => {
  const [imageError, setImageError] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Check if book has a real uploaded photo (not legacy unsplash stock)
  const isRealPhoto = Boolean(
    book.coverUrl &&
    !book.coverUrl.includes('unsplash.com') &&
    (book.coverUrl.startsWith('data:image/') || book.coverUrl.startsWith('http'))
  );
  const [effectiveCoords, setEffectiveCoords] = useState<{ lat: number; lng: number } | null>(
    userCoordinates || null
  );

  useEffect(() => {
    if (userCoordinates) {
      setEffectiveCoords(userCoordinates);
    } else {
      try {
        const stored = sessionStorage.getItem('kitto_user_coords') || sessionStorage.getItem('bookswap_user_coords');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && typeof parsed.lat === 'number') {
            setEffectiveCoords(parsed);
          }
        }
      } catch {
        // ignore
      }
    }
  }, [userCoordinates]);

  const coords = bookCoordinates(book);
  const distanceKm = effectiveCoords && coords
    ? calculateDistanceKm(effectiveCoords.lat, effectiveCoords.lng, coords.lat, coords.lng)
    : null;
  const address = bookAddress(book);
  const area = address.match(/^.{1,44}?\b(?:shahri|tumani)\b/i)?.[0]
    || address.split(',')[0].trim() || address;
  const isSwapped = book.status === 'swapped' || Boolean(book.isCompleted);

  const isTemporary = book.swapTerm?.type === 'temporary';
  const isGift = book.swapTerm?.type === 'gift' || book.type === 'gift';
  const isTemporarilyGiven = book.status === 'temporarily_given';

  const getActionLabel = () => {
    if (isGift) {
      return isSwapped ? 'Mavjud' : 'Topshirildi';
    }
    if (isTemporary) {
      return isTemporarilyGiven ? 'Faollashtirish' : "O'qilmoqda";
    }
    return isSwapped ? 'Almashuv' : 'Band qilish';
  };

  const isInactive = isSwapped || isTemporarilyGiven;

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    if (onDeleteBook) {
      onDeleteBook(book.id, e);
    }
    setConfirmDelete(false);
  };

  const handleCancelDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDelete(false);
  };

  const handleToggleStatusClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleStatus) {
      onToggleStatus(book.id, e);
    }
  };

  const type = book.swapTerm?.type || (isGift ? 'gift' : 'permanent');
  const due = book.loanInfo?.dueAt ? new Date(book.loanInfo.dueAt) : null;
  const state = isTemporarilyGiven
    ? (due && Number.isFinite(due.getTime()) ? due.toLocaleDateString('uz-UZ',{day:'numeric',month:'long'})+' gacha' : 'Mutolaada')
    : isSwapped ? 'Yakunlangan' : book.status==='reserved'||book.status==='in_exchange' ? 'Band' : listingNames[type];

  return (
    <article
      onClick={() => onClick(book)}
      className={`book-tile group relative flex flex-col bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-stone-200/90 dark:border-zinc-800 shadow-book  cursor-pointer ${
        isInactive ? 'opacity-85' : ''
      }`}
    >
      {/* Cover Image Container */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100 dark:bg-zinc-950">
        {isRealPhoto && !imageError ? (
          <KittoImage sizes="(max-width: 639px) 46vw, (max-width: 1080px) 30vw, 270px"
            src={book.coverUrl}
            alt={book.title}
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out"
            loading="lazy"
          />
        ) : (
          <div className="cover-placeholder"><BookOpen aria-hidden="true" size={32}/></div>
        )}
      </div>
      <div className="tile-info">
        {onToggleSave && (
          <button className="tile-save" type="button" id={`save-btn-${book.id}`}
            aria-pressed={isSaved} title={isSaved ? 'Saqlanganlardan chiqarish' : 'Saqlash'}
            onClick={e=>{e.stopPropagation();onToggleSave(book.id,e)}}>
            <Bookmark strokeWidth={1.55} size={19} fill={isSaved?'currentColor':'none'}/>
          </button>
        )}
        <h3><button type="button" title={book.title} onClick={e=>{e.stopPropagation();onClick(book)}}>{book.title||'Nomsiz kitob'}</button></h3>
        <p className="tile-author">{book.author||'Muallif ko‘rsatilmagan'}</p>
        <p className="tile-meta"><span>{state}</span>{[book.category||book.genre,book.condition&&formatBookCondition(book.condition)].filter(Boolean).map((v,i)=><span key={i}>{v}</span>)}</p>
        {/* Human-readable Address Text & Distance */}
        <div className="book-location">
          <div className="flex items-center gap-1 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
            <span className="tile-area" title={address}>
              {distanceKm !== null
                ? `Sizdan ${formatDistance(distanceKm)} • ${area}`
                : area}
            </span>
          </div>
          <div className="tile-owner">
            <button
              type="button"
              id={`book-owner-${book.id}`}
              onClick={(e) => {
                e.stopPropagation();
                if (onOpenUserProfile) {
                  onOpenUserProfile(book.ownerId, e);
                }
              }}
              className="text-[10px] text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-stone-100 hover:underline shrink-0 transition-colors font-medium"
              title="Kitobxon profilini ko'rish"
            >
              {book.ownerName || 'Kitob egasi'}
            </button>
            {(book.ownerIsTrusted || (book.ownerTrustScore && book.ownerTrustScore >= 3)) && (
              <span
                className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-teal-500/15 text-teal-700 dark:text-teal-400 text-[9px] font-bold border border-teal-500/20"
                title="Ishonchli kitobxon (Tasdiqlangan bitimlar)"
              >
                <ShieldCheck className="w-2.5 h-2.5 text-teal-500" />
                <span>Ishonchli</span>
              </span>
            )}
          </div>
        </div>

        {/* Action Controls for Non-My Listing Cards (Feed View) */}
        {!isMyListing && onOpenSwapModal && (
          <div className="book-exchange">
            <span className="tile-price">
              {priceLabel(book.swapTerm?.type, book.swapTerm?.priceUZS) || book.swapTerm?.durationLabel || 'Almashuv'}
            </span>
            {priced(book.swapTerm?.type) ? (
              <button type="button" className="bg-teal-700 text-white rounded-xl px-3 py-1 text-xs" onClick={e=>{e.stopPropagation();onClick(book)}}>Ko‘rish</button>
            ) : isGift ? (
              <button
                type="button"
                id={`book-gift-btn-${book.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onClick(book);
                }}
                className="py-1 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold flex items-center gap-1 shadow-xs transition-all active:scale-95 shrink-0"
                title="Kitobni qabul qilish"
              >
                <Gift className="w-3 h-3 text-white" />
                <span>Olish</span>
              </button>
            ) : isTemporary ? (
              <button
                type="button"
                id={`book-borrow-btn-${book.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onClick(book);
                }}
                className="py-1 px-3 rounded-xl bg-teal-700 hover:bg-teal-700 active:scale-95 text-white text-[11px] font-semibold flex items-center gap-1 shadow-xs transition-all shrink-0"
                title="Vaqtincha mutolaa"
              >
                <Clock className="w-3 h-3 text-white" />
                <span>O‘qish</span>
              </button>
            ) : (
              <button
                type="button"
                id={`book-swap-btn-${book.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenSwapModal(book);
                }}
                className="py-1 px-3 rounded-xl bg-teal-700 hover:bg-teal-700 active:scale-95 text-white text-[11px] font-semibold flex items-center gap-1 shadow-xs transition-all shrink-0"
                title="Almashish taklifini yuborish"
              >
                <ArrowLeftRight className="w-3 h-3 text-white" />
                <span>Almashish</span>
              </button>
            )}
          </div>
        )}

        {/* Action Controls for "E'lonlar" View */}
        {isMyListing && (
          <div className="mt-3 pt-2.5 border-t border-stone-200/80 dark:border-zinc-800 flex flex-col gap-2">
            {!confirmDelete ? (
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleStatusClick}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-semibold tracking-wide flex items-center justify-center gap-1 transition-all border ${
                    isInactive
                      ? 'bg-stone-100 text-stone-600 border border-stone-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800'
                      : 'bg-teal-50 text-teal-900 border border-teal-200 dark:bg-teal-950/20 dark:text-teal-400 dark:border-teal-900/50'
                  }`}
                  title="Kitob holatini o'zgartirish"
                >
                  <RefreshCw className="w-3 h-3 shrink-0" />
                  <span>{getActionLabel()}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDeleteClick}
                  className="p-1.5 rounded-lg text-red-700 hover:text-red-900 dark:text-red-400 border border-transparent hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
                  title="O'chirish"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div
                onClick={(e) => e.stopPropagation()}
                className="p-2 rounded-xl bg-stone-100 dark:bg-zinc-800/90 border border-stone-300 dark:border-zinc-700 text-center animate-in fade-in duration-150"
              >
                <div className="text-[10px] text-red-700 dark:text-red-400 font-bold mb-1.5">
                  Rostdan ham o&apos;chirasizmi?
                </div>
                <div className="flex items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDeleteClick}
                    className="px-2.5 py-1 rounded-md bg-red-700 hover:bg-red-800 text-white text-[10px] font-bold shadow-xs active:scale-95 transition-all"
                  >
                    Ha, o&apos;chirish
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelDelete}
                    className="px-2 py-1 rounded-md bg-stone-200 dark:bg-zinc-700 text-stone-700 dark:text-stone-200 text-[10px] hover:bg-stone-300 dark:hover:bg-zinc-600 transition-all"
                  >
                    Bekor qilish
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </article>
  );
};
