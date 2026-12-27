'use client';
import { durationText } from '@/lib/exchangeDuration';
import { BackLink } from "@/components/BackLink";
import {isCatalogCover} from '@/lib/catalog-cover';
import { KittoImage } from '@/components/KittoImage';
import {Toggle} from '@/components/Hub'
import {ShopLink} from '@/components/Shops'

import {RequestBook} from '@/components/Requests'
import { priced, listingNames, priceLabel } from '@/lib/listings';
import { ReadingStatus } from '@/components/Reader';
import { useBookmarks } from '@/components/useBookmarks';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen,
  MapPin,
  Share2,
  ShieldCheck,
  ArrowLeftRight,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { useToast } from '@/context/ToastContext';
import { Book } from '@/types/book';
import { bookAddress, bookCoordinates } from '@/lib/geo-utils';
import { booksService } from '@/services/db';
import { SwapRequestModal } from '@/components/exchange/SwapRequestModal';
import { BottomNav } from '@/components/BottomNav';
import { Header } from '@/components/Header';
import { Trust, useBlocks } from '@/components/Trust';
import {
  Phone,
  MessageCircle,
  Gift,
  ChevronRight,
  Send,
  Heart,
} from 'lucide-react';
import styles from './listing.module.css';

interface BookClientViewProps {
  initialBook: Book | null;
  bookId: string;
  fromWishlist: boolean;
}

export const BookClientView: React.FC<BookClientViewProps> = ({
  initialBook,
  bookId,
  fromWishlist,
}) => {
  const router = useRouter();
  const blocked = useBlocks();
  const [broken, setBroken] = useState(false);
  const [loaded, setLoaded] = useState(Boolean(initialBook));
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const { startConversation } = useChat();
  const { showToast } = useToast();

  const [book, setBook] = useState<Book | null>(initialBook);
  const [allBooks, setAllBooks] = useState<Book[]>([]);
  const { savedBookIds, save } = useBookmarks();
  const isSaved = savedBookIds.has(bookId);
  const [isSwapModalOpen, setIsSwapModalOpen] = useState(false);

  // Load latest book details if not present or refreshed
  useEffect(() => {
    let active = true;
    setBroken(false);
    booksService.getBooks().then((books) => {
      if (!active) return;
      setLoaded(true);
      setAllBooks(books);
      const found = books.find((b) => b.id === bookId);
      if (found) setBook(found);
    });

    return () => {
      active = false;
    };
  }, [bookId]);

  const toggleSave = () => save(bookId);

  const handleStartChat = () => {
    if (!book) return;
    if (!isAuthenticated) {
      openAuthModal('Xabar yozish uchun tizimga kiring');
      return;
    }
    const threadId = startConversation(book);
    if (threadId)
      router.push(`/messages?thread=${encodeURIComponent(threadId)}`);
  };

  const handleShare = async () => {
    const url =
      typeof window !== 'undefined'
        ? window.location.href
        : `https://kitto-fakv.vercel.app/book/${bookId}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: book?.title || 'Kitto.uz',
          text: `Kitto.uz orqali kitob almashing: ${book?.title} (${book?.author})`,
          url,
        });
      } catch {
        // ignore
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        showToast('Havola nusxalandi!', 'success');
      } catch {
        showToast('Havolani nusxalab bo‘lmadi', 'error');
      }
    }
  };

  const pin = book && bookCoordinates(book);
  const isOwner = user?.id && book?.ownerId && user.id === book.ownerId;

  const paid = priced(book?.swapTerm?.type);
  const gift = book?.swapTerm?.type === 'gift' || book?.type === 'gift';
  const temporary = book?.swapTerm?.type === 'temporary';
  const unavailable = book?.status !== 'active' || book?.isCompleted;
  const restricted = !!book && blocked.includes(book.ownerId);
  const phone = book?.ownerContact?.replace(/[ ()-]/g, '') || '';
  const callable =
    isAuthenticated &&
    !restricted &&
    !isOwner &&
    /^\+?[1-9]\d{7,14}$/.test(phone);
  const related = React.useMemo(() => {
    if (!book) return [];
    const priority = (item: Book) =>
      Number(item.category === book.category) +
      2 * Number(item.author === book.author);
    return allBooks
      .filter(
        (item) =>
          item.id !== book.id &&
          item.status === 'active' &&
          !item.isCompleted &&
          !blocked.includes(item.ownerId),
      )
      .sort((a, b) => priority(b) - priority(a))
      .slice(0, 6);
  }, [allBooks, book, blocked]);
  const suggestions = book && related.length > 0 && (
    <section className={styles.related} aria-label="Boshqa kitoblar">
      <div>
        <h2>Boshqa kitoblar</h2>
        <Link href="/catalog">
          Katalog <ChevronRight size={16} />
        </Link>
      </div>
      <ul>
        {related.map((item) => (
          <li key={item.id}>
            <Link href={'/book/' + encodeURIComponent(item.id)}>
              {item.coverUrl ? (
                <KittoImage width={96} height={128} loading="lazy" src={item.coverUrl} alt="" />
              ) : (
                <BookOpen size={32} />
              )}
              <div>
                <strong>{item.title}</strong>
                <span>{item.author}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
  const back = fromWishlist ? '/wishlist' : '/catalog';
  const shareUrl =
    'https://kitto-fakv.vercel.app/book/' + encodeURIComponent(bookId);
  return (
    <div className={styles.page}>
      <Header showSearch />
      <main className={styles.main}>
        <BackLink fallback={back} />
        {!loaded ? (
          <p role="status">Kitob yuklanmoqda…</p>
        ) : !book ? (
          <h1>Kitob topilmadi</h1>
        ) : (
          <article className={styles.grid}>
            <figure className={styles.cover}>
              {book.coverUrl && !broken ? (
                <KittoImage width={900} height={1200} sizes="(max-width: 768px) 95vw, 600px"
                  src={book.coverUrl}
                  onError={() => setBroken(true)}
                  alt={book.title + ' muqovasi'}
                />
              ) : (
                <BookOpen size={72} />
              )}
            </figure>
            <section className={styles.info}>
              <div className={styles.meta}>
                {gift ? <Gift size={17} /> : <ArrowLeftRight size={17} />}
                <strong>
                  {paid ? listingNames[book.swapTerm.type] : gift
                    ? 'Bepul hadya'
                    : temporary
                      ? 'Vaqtincha mutolaa'
                      : book.swapTerm.exchangeMode==='temporary'?'Vaqtinchalik almashuv · ' + durationText(book.swapTerm.durationPreset):'Doimiy almashuv'}
                </strong>
                <span>{book.condition}</span>
                {isCatalogCover(book.coverUrl)&&<span>Katalog muqovasi</span>}
              </div>
              <h1>{book.title}</h1>
              <p className={styles.author}>{book.author}</p>
              {paid && <strong className={styles.price}>{priceLabel(book.swapTerm.type,book.swapTerm.priceUZS)}</strong>}
              <div className={styles.tags}>
                {book.category && <span>{book.category}</span>}
                {temporary && book.swapTerm.durationLabel && (
                  <span>{book.swapTerm.durationLabel}</span>
                )}
              </div>
              <div className={styles.address}>
                <MapPin size={16} />
                {bookAddress(book)}
                {pin && (
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href={`https://yandex.uz/maps/?pt=${pin.lng},${pin.lat}&z=16&l=map`}
                  >
                    Xaritada
                  </a>
                )}
              </div>
              <div className={styles.actions}>
                {isOwner ? (
                  <Link href="/cabinet" className={styles.primary}>
                    Javonimga o‘tish
                  </Link>
                ) : restricted ? (
                  <p>Suhbat mavjud emas</p>
                ) : (
                  <button className={styles.primary} onClick={handleStartChat}>
                    <Send size={18} />
                    Egasiga yozish
                  </button>
                )}
                {!restricted && !isOwner && !unavailable && book.swapTerm.type==='sale' && <Toggle key={book.id} book={book.id}/>}
                {!restricted && !isOwner && !unavailable && (paid||gift||temporary) && <RequestBook key={book.id} book={book}/> }
                {unavailable && (
                  <p>
                    {book.status === 'temporarily_given'
                      ? 'Hozir mutolaada'
                      : 'E’lon faol emas'}
                  </p>
                )}
                {!restricted && !isOwner && !paid && !gift && !unavailable && (
                  <button
                    onClick={() =>
                      isAuthenticated
                        ? setIsSwapModalOpen(true)
                        : openAuthModal('Almashuv uchun tizimga kiring')
                    }
                  >
                    <ArrowLeftRight size={17} />
                    Almashuvni taklif qilish
                  </button>
                )}
                <div className={styles.row}>
                  {callable && (
                    <>
                      <a href={'tel:' + phone}>
                        <Phone size={16} />
                        Qo‘ng‘iroq
                      </a>
                      <a href={'sms:' + phone}>
                        <MessageCircle size={16} />
                        SMS
                      </a>
                    </>
                  )}
                  <button
                    onClick={handleShare}
                    aria-label="Ulashish"
                    title="Ulashish"
                  >
                    <Share2 size={17} />
                    {!callable && 'Ulashish'}
                  </button>
                  <button
                    onClick={toggleSave}
                    aria-pressed={isSaved}
                    aria-label={
                      isSaved ? 'Saqlanganlardan chiqarish' : 'Saqlash'
                    }
                    title={isSaved ? 'Saqlanganlardan chiqarish' : 'Saqlash'}
                  >
                    <Heart fill={isSaved ? 'currentColor' : 'none'} size={18} />
                    {!callable && (isSaved ? 'Saqlandi' : 'Saqlash')}
                  </button>
                </div>
              </div>
              <p className={styles.note}>
                <ShieldCheck size={16} />
                <Link href="/safety" className="underline underline-offset-4">Kitobni jamoat joyida uchrashib, holatini tekshirgach oling.</Link>
              </p>
              <a
                className={styles.telegram}
                target="_blank"
                rel="noopener noreferrer"
                href={
                  'https://t.me/share/url?url=' +
                  encodeURIComponent(shareUrl) +
                  '&text=' +
                  encodeURIComponent(book.title)
                }
              >
                <Send size={16} />
                Telegram’da ulashish
              </a>
              {related.length === 1 && suggestions}
            </section>
            <div className={styles.details}>
              {book.swapTerm.type==="sale" && !restricted && <ShopLink owner={book.ownerId}/>}
              {book.ownerId && (
                <div className={styles.owner}>
                  <Link href={'/user/' + encodeURIComponent(book.ownerId)}>
                    <span>{(book.ownerName || 'K').charAt(0)}</span>
                    <div>
                      <strong>{book.ownerName || 'Kitobxon'}</strong>
                      <small>Kitob egasining javoni</small>
                    </div>
                    <ChevronRight size={18} />
                  </Link>
                  <Trust target={book.ownerId} />
                </div>
              )}
              <ReadingStatus book={book} />
            </div>
            {(book.description || book.swapTerm?.returnConditionNote) && (
              <div className={styles.description}>
                {book.description && (
                  <>
                    <h2>Kitob haqida</h2>
                    <p>{book.description}</p>
                  </>
                )}
                {book.swapTerm?.returnConditionNote && (
                  <>
                    <h2>Egasining eslatmasi</h2>
                    <p>{book.swapTerm.returnConditionNote}</p>
                  </>
                )}
              </div>
            )}
          </article>
        )}
        {related.length > 1 && suggestions}
      </main>
      {/* Swap Request Modal */}
      {book && (
        <SwapRequestModal
          isOpen={isSwapModalOpen}
          targetBook={book}
          allBooks={allBooks}
          onClose={() => setIsSwapModalOpen(false)}
          onSwapSubmitted={(txnId, threadId) => {
            if (threadId)
              router.push(`/messages?thread=${encodeURIComponent(threadId)}`);
          }}
        />
      )}
      {/* Mobile Bottom Nav */}
      <BottomNav />
    </div>
  );
};
