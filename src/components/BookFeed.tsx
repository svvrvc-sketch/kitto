/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { PageBar } from './PageBar';
import { BackLink } from "@/components/BackLink";
import { KittoImage } from '@/components/KittoImage';
import type {SwapType as SectionKind} from '@/types/book'
const sections = {
 sale:['Sotib olish','Narxni tekshiring va xarid so‘rovini yuboring.','Kitob sotish'],
 gift:['Sovg‘aga olish','Sovg‘ani olish uchun egasiga so‘rov yuboring.','Hadya qilish'],
 temporary:['Bepul mutolaa','Muddat tugaganda kitobni egasiga qaytaring.','O‘qishga berish'],
 permanent:['Almashish','Javoningizdan kitob tanlab taklif yuboring.','Almashuvga qo‘yish'],
 rent:['Ijaraga olish','Kunlar sonini tanlang va jami narxni ko‘ring.','Ijaraga berish']
}
import { listingNames, listingType, exchangeable } from '@/lib/listings';
import { Sections } from './Sections';
import { Library, ReadingList, useReader } from './Reader';
import { useBlocks } from './Trust';
import { score, norm } from '@/lib/reader';
import { supabase as readerDb,isSupabaseConfigured as connected } from '@/lib/supabase';
import { MarketCard } from './MarketCard';
import { Requests } from './Requests';
import { MyBooks } from './MyBooks';
import { useBookmarks } from '@/components/useBookmarks';
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Book, AppTab, FeedFilterType, BookStatus } from '@/types/book';
import { Header } from '@/components/Header';
import { BookCard } from '@/components/BookCard';
import { BookDetailModal } from '@/components/BookDetailModal';
import { AddBookModal } from '@/components/AddBookModal';
import { EmptyState } from '@/components/EmptyState';
import { BottomNav } from '@/components/BottomNav';
import { CitySelectorModal } from '@/components/CitySelectorModal';
import { ProfileTab } from '@/components/ProfileTab';
import { MessagesTab } from '@/components/MessagesTab';
import { GeolocationPrompt } from '@/components/GeolocationPrompt';
import { RegionRestrictionModal } from '@/components/RegionRestrictionModal';
import { SupportModal } from '@/components/SupportModal';
import { SwapRequestModal } from '@/components/exchange/SwapRequestModal';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useChat } from '@/context/ChatContext';
import { useTheme } from '@/context/ThemeContext';
import { calculateDistanceKm, bookAddress, bookCoordinates, bookRegion } from '@/lib/geo-utils';
import { UZBEKISTAN_REGIONS } from '@/lib/regions';
import { BOOK_CATEGORIES, formatBookCondition, normalizeBookCategory } from '@/lib/book-constants';
import { booksService, STORAGE_BOOKS_KEY, mapRowToBook } from '@/services/db';
import { BookGridSkeleton } from '@/components/BookCardSkeleton';
import { Search, X, BookOpen, BookCopy, Inbox, Bookmark, SlidersHorizontal, ChevronDown } from 'lucide-react';

const SESSION_GEO_COORDS_KEY = 'kitto_user_coords';
const STORAGE_GEO_DISMISSED_KEY = 'kitto_geo_prompt_dismissed';

type CatalogSort = 'low' | 'high' | 'popular' | 'personal' | 'recommended' | 'latest' | 'oldest' | 'title' | 'title-desc';
const categoryOf = (b: Book) => normalizeBookCategory(b.category || b.genre);
const cityOf = bookRegion;
const conditionOf = (b: Book) => b.condition ? formatBookCondition(b.condition) : '';
const CONDITIONS = ['Yangi', "A'lo holatda", "O'qilgan (yaxshi)", "O'rtacha"];
const isPublicBook = (b: Book) => b.status !== 'swapped' && b.status !== 'in_exchange' && !b.isCompleted && (b as { is_available?: boolean }).is_available !== false && (b as { isAvailable?: boolean }).isAvailable !== false;

export function BookFeed({ saved = false,shelfTab,kind,initialGenre='' }: { shelfTab?:string;initialGenre?:string;saved?: boolean;kind?:SectionKind }) {
  const router = useRouter();
  const blocked=useBlocks();
  const {data:history,change,search}=useReader();
  const reading = shelfTab === 'reading';
  const requests = saved && shelfTab === 'requests';
  const bookmarks = saved && shelfTab === 'saved';
  const mine = saved && !reading && !requests && !bookmarks;
  const [counts,setCounts]=useState<Record<string,number>>({});
  const { user, openAuthModal, openPhonePrompt, hasValidPhone } = useAuth();
  const { showToast } = useToast();
  const { startConversation, totalUnreadCount } = useChat();

  // Books and saved IDs state: Default [] on fresh start
  const [books, setBooks] = useState<Book[]>([]);
  const { savedBookIds, save } = useBookmarks();
  const [isHydrated, setIsHydrated] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isLoadingBooks, setIsLoadingBooks] = useState(true);

  // User Geolocation Coordinates & First Launch Prompt State
  const [userCoordinates, setUserCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [isGeoPromptOpen, setIsGeoPromptOpen] = useState(false);

  // Unified 5-Tab state: 'home' | 'saved' | 'messages' | 'my_listings' | 'profile'
  const [currentTab, setCurrentTab] = useState<AppTab>(saved ? 'saved' : 'home');

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [exchangeFilter,setExchangeFilter]=useState<'all'|'permanent'|'temporary'>('all');
  const [feedFilter, setSection] = useState<FeedFilterType>(kind||'all');
  const setFeedFilter = (value:FeedFilterType) => {
    if (kind || value !== 'all') {
      router.push(value==='all'?'/catalog?all=1':'/catalog/'+value)
      return
    }
    setSection(value);
    if (saved) return;
    const url = new URL(window.location.href);
    if (value === 'all') url.searchParams.delete('section');
    else url.searchParams.set('section',value);
    url.searchParams.delete('book');
    window.history.replaceState(window.history.state,'',url);
  };
  const [categoryFilter, setCategoryFilter] = useState(initialGenre);
  const [cityFilter, setCityFilter] = useState('');
  const [conditionFilter, setConditionFilter] = useState('');
  const [distanceFilter, setDistanceFilter] = useState('');
  const [catalogSort, setCatalogSort] = useState<CatalogSort>('recommended');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const resetFilters = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('q');url.searchParams.delete('genre');if(!kind&&!saved)url.searchParams.set('all','1');
    window.history.replaceState(window.history.state,'',url);
    setExchangeFilter('all'); setSearchQuery(''); if(!kind)setFeedFilter('all'); setCategoryFilter(''); setCityFilter('');
    setConditionFilter(''); setDistanceFilter(''); setCatalogSort('recommended');
  };
  const options = useMemo(() => {
    const active = books.filter(b => b && isPublicBook(b));
    const unique = (list: string[]) => Array.from(new Set(list.filter(Boolean))).sort((a,b)=>a.localeCompare(b,'uz'));
    return {
      categories:unique([...BOOK_CATEGORIES,...active.map(categoryOf)]),
      conditions:unique([...CONDITIONS,...active.map(conditionOf)]),
      count:active.length,
      hasCoordinates:active.some(b=>Boolean(bookCoordinates(b))),
    };
  }, [books]);
  const hasAdvanced = options.count > 1;
  const showDistance = Boolean(userCoordinates && options.hasCoordinates);
  const effectiveCategory = categoryFilter;
  const effectiveCity = hasAdvanced ? cityFilter : '';
  const effectiveCondition = hasAdvanced ? conditionFilter : '';
  const effectiveDistance = hasAdvanced && showDistance ? distanceFilter : '';
  const effectiveSort = hasAdvanced ? catalogSort : 'recommended';
  const advancedCount = [effectiveCategory,effectiveCity,effectiveCondition,effectiveDistance].filter(Boolean).length;
  useEffect(()=>{
    if (!hasAdvanced) {
      setAdvancedOpen(false);setCityFilter('');setConditionFilter('');
      setDistanceFilter('');setCatalogSort('recommended');
    }
    if (!showDistance) setDistanceFilter('');
  },[hasAdvanced,showDistance]);

  // Modals state
  useEffect(()=>{
    if(effectiveSort!=='popular'||!connected)return;
    let active=true;
    const load=async()=>{
      const {data,error}=await readerDb.rpc('kitto_popular');
      if(!active)return;
      if(error){setCatalogSort('recommended');showToast('Saqlashlar sonini yuklab bo‘lmadi','error');return}
      setCounts(Object.fromEntries((data||[]).map((r:{book:string,total:number})=>[r.book,r.total])));
    };
    void load();window.addEventListener('kitto:popular',load);
    return ()=>{active=false;window.removeEventListener('kitto:popular',load)};
  },[effectiveSort,showToast]);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);
  const [isRegionBlockedModalOpen, setIsRegionBlockedModalOpen] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [isSwapModalOpen, setIsSwapModalOpen] = useState(false);
  const [swapModalTargetBook, setSwapModalTargetBook] = useState<Book | null>(null);
  const [pendingSwapTargetBook, setPendingSwapTargetBook] = useState<Book | null>(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Regional check: Kitto now operates throughout the entire Republic of Uzbekistan!
  const isOutsideTashkent = false;

  const handleOpenSwapModal = useCallback(
    (targetBook: Book) => {
      // If book is a gift, do not demand a reciprocal book swap
      if (!exchangeable(targetBook)) {
        if (!user) {
          openAuthModal('Kitob egasiga yozish uchun tizimga kiring');
          return;
        }
        const threadId = startConversation(targetBook);
        router.push(`/messages?thread=${threadId}`);
        return;
      }
      if (!user) {
        openAuthModal('Kitob almashish taklifini yuborish uchun tizimga kiring');
        return;
      }
      if (!user.contact || user.contact.includes('@') || !hasValidPhone) {
        openPhonePrompt('Kitob almashish taklifini yuborish uchun telefon raqamingizni kiritish majburiy!');
        return;
      }
      setSwapModalTargetBook(targetBook);
      setIsSwapModalOpen(true);
    },
    [user, openAuthModal, openPhonePrompt, hasValidPhone, startConversation, router],
  );

  // Global dark mode from ThemeContext
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    if (saved) return;
    const q = new URLSearchParams(window.location.search).get('q')?.trim().slice(0,100);
    if (q) setSearchQuery(q);
    setSection(kind || listingType(new URLSearchParams(window.location.search).get('section')) || 'all');
  }, [saved,kind]);

  // Strict SSR mount guard and Cloud Database Hydration
  useEffect(() => {
    try {
      let sessionGeo: string | null = null;
      let storedDismissed: string | null = null;
      try {
        sessionGeo =
          sessionStorage.getItem(SESSION_GEO_COORDS_KEY) || sessionStorage.getItem('bookswap_user_coords');
        storedDismissed =
          localStorage.getItem(STORAGE_GEO_DISMISSED_KEY) ||
          localStorage.getItem('bookswap_geo_prompt_dismissed');
      } catch {
        storedDismissed = '1';
      }

      if (sessionGeo) {
        try {
          const parsedGeo = JSON.parse(sessionGeo);
          if (parsedGeo && typeof parsedGeo.lat === 'number') {
            setUserCoordinates(parsedGeo);
          }
        } catch {
          // ignore
        }
      } else if (!saved && !storedDismissed) {
        setIsGeoPromptOpen(true);
      }

      // 3. Asynchronously load books catalog via booksService (Supabase Cloud + offline fallback)
      setIsLoadingBooks(true);
      booksService
        .getBooks()
        .then((fetchedBooks) => {
          setBooks(fetchedBooks);
          setIsLoadingBooks(false);

          // Deep-link handler: open book detail modal if ?book={id}
          const urlParams = new URLSearchParams(window.location.search);
          const bookParam = urlParams.get('book');

          if (bookParam && fetchedBooks.length > 0) {
            const found = fetchedBooks.find((b) => b.id === bookParam);
            if (found) {
              setSelectedBook(found);
              setIsDetailModalOpen(true);
            }
          }
        })
        .catch((err) => {
          setLoadFailed(true);
          console.error('Failed to load books from service:', err);
          setIsLoadingBooks(false);
        });
    } catch (e) {
      setLoadFailed(true);
      console.error('Failed to load local storage:', e);
      setIsLoadingBooks(false);
    }
    setIsHydrated(true);
  }, [saved,kind]);

  // Real-time Cloud Synchronization for Books table
  useEffect(() => {
    const unsubscribe = booksService.subscribeToBooks((payload) => {
      if (payload.eventType === 'INSERT' && payload.new) {
        const newBook = mapRowToBook(payload.new);
        setBooks((prev) => [newBook, ...prev.filter((b) => b.id !== newBook.id)]);
      } else if (payload.eventType === 'UPDATE' && payload.new) {
        const updatedBook = mapRowToBook(payload.new);
        setBooks((prev) => prev.map((b) => (b.id === updatedBook.id ? updatedBook : b)));
        setSelectedBook((curr) => (curr && curr.id === updatedBook.id ? updatedBook : curr));
      } else if (payload.eventType === 'DELETE' && payload.old) {
        setBooks((prev) => prev.filter((b) => b.id !== payload.old.id));
        setSelectedBook((curr) => (curr && curr.id === payload.old.id ? null : curr));
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Listen for coords updates from YandexMapPicker
  useEffect(() => {
    const handleCoordsUpdated = (e: any) => {
      if (e.detail && typeof e.detail.lat === 'number') {
        setUserCoordinates(e.detail);
      }
    };
    window.addEventListener('kitto_coords_updated', handleCoordsUpdated);
    window.addEventListener('bookswap_coords_updated', handleCoordsUpdated);
    return () => {
      window.removeEventListener('kitto_coords_updated', handleCoordsUpdated);
      window.removeEventListener('bookswap_coords_updated', handleCoordsUpdated);
    };
  }, []);

  // Listen for real-time status updates dispatched from exchange proposals or QR codes
  useEffect(() => {
    const handleStatusUpdated = (e: any) => {
      if (e.detail && e.detail.bookId && e.detail.status) {
        setBooks((prev) =>
          prev.map((b) => (b.id === e.detail.bookId ? { ...b, status: e.detail.status } : b)),
        );
      }
    };
    window.addEventListener('kitto_book_status_updated', handleStatusUpdated);
    return () => {
      window.removeEventListener('kitto_book_status_updated', handleStatusUpdated);
    };
  }, []);

  // Automatically sync in-memory user books whenever user profile (genres, wishlist, contact) is updated
  useEffect(() => {
    if (user && isHydrated) {
      setBooks((prevBooks) => {
        let changed = false;
        const updated = prevBooks.map((b) => {
          if (b.ownerId === user.id) {
            const genresDiffer =
              JSON.stringify(b.ownerFavoriteGenres || []) !== JSON.stringify(user.favoriteGenres || []);
            const wishlistDiffers =
              JSON.stringify(b.ownerWishlist || []) !== JSON.stringify(user.wishlistBooks || []);
            const nameDiffers = b.ownerName !== user.name;
            const contactDiffers = b.ownerContact !== user.contact;

            if (genresDiffer || wishlistDiffers || nameDiffers || contactDiffers) {
              changed = true;
              return {
                ...b,
                ownerName: user.name,
                ownerContact: user.contact,
                ownerFavoriteGenres: user.favoriteGenres || [],
                ownerWishlist: user.wishlistBooks || [],
              };
            }
          }
          return b;
        });
        return changed ? updated : prevBooks;
      });
    }
  }, [user, isHydrated]);

  // Persist books
  const persistBooks = (updatedList: Book[]) => {
    setBooks(updatedList);
    try {
      localStorage.setItem(STORAGE_BOOKS_KEY, JSON.stringify(updatedList));
    } catch (e) {
      console.error('Failed to persist books:', e);
    }
  };

  const handleToggleSave = useCallback(
    (bookId: string, e?: React.MouseEvent) => {
      e?.stopPropagation();
      save(bookId);
    },
    [save],
  );

  // Add new book
  const handleAddBook = async (newBook: Book) => {
    await booksService.addBook(newBook);
    setBooks(prev => [newBook,...prev.filter(book=>book.id!==newBook.id)]);
    if (pendingSwapTargetBook && exchangeable(newBook)) {
      const target = pendingSwapTargetBook;
      setPendingSwapTargetBook(null);
      setSwapModalTargetBook(target);
      setIsSwapModalOpen(true);
      showToast(
        `"${newBook.title}" eʼlon qilindi! Endi almashuv taklifini tasdiqlashingiz mumkin`,
        'success',
      );
      return;
    }

    setPendingSwapTargetBook(null);
    showToast(`"${newBook.title}" e'lon qilindi!`, 'success');
    setSelectedBook(newBook);
    setIsDetailModalOpen(true);
  };

  // Delete book permanently & cleanup matching saved IDs
  const handleDeleteBook = async (bookId: string) => {
    const updated = books.filter((b) => b.id !== bookId);
    try { await booksService.deleteBook(bookId); } catch {
      showToast('O‘zgarish saqlanmadi. Faol so‘rovlarni tekshiring.', 'error');
      return;
    }
    persistBooks(updated);

    save(bookId, true);

    if (selectedBook?.id === bookId) {
      setIsDetailModalOpen(false);
      setSelectedBook(null);
    }

    showToast("E'lon muvaffaqiyatli o'chirildi", 'info');
  };

  // Toggle book status (supports active <-> temporarily_given for temporary books, and active <-> swapped for permanent/gift)
  const handleToggleStatus = async (bookId: string) => {
    const targetBook = books.find((b) => b.id === bookId);
    if (!targetBook) return;

    let newStatus: BookStatus = 'swapped';
    let newLoanInfo = undefined;

    const isTemporary = targetBook.swapTerm?.type === 'temporary';
    if (isTemporary) {
      if (targetBook.status === 'temporarily_given') {
        newStatus = 'active';
      } else {
        newStatus = 'temporarily_given';
        let durationDays = 14;
        if (targetBook.swapTerm?.durationPreset === '1_week') durationDays = 7;
        else if (targetBook.swapTerm?.durationPreset === '2_weeks') durationDays = 14;
        else if (targetBook.swapTerm?.durationPreset === '1_month') durationDays = 30;
        const lentAt = new Date().toISOString();
        const dueAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();
        newLoanInfo = { lentAt, dueAt };
      }
    } else {
      newStatus = targetBook.status === 'swapped' || targetBook.isCompleted ? 'active' : 'swapped';
    }

    const updated = books.map((b) => {
      if (b.id === bookId) {
        return {
          ...b,
          status: newStatus,
          loanInfo: newLoanInfo,
          isCompleted: newStatus === 'swapped',
        };
      }
      return b;
    });

    try { await booksService.updateBookStatus(bookId, newStatus, newLoanInfo); } catch {
      showToast('O‘zgarish saqlanmadi. Faol so‘rovlarni tekshiring.', 'error');
      return;
    }
    persistBooks(updated);

    if (selectedBook && selectedBook.id === bookId) {
      const updatedBook = updated.find((x) => x.id === bookId);
      if (updatedBook) setSelectedBook(updatedBook);
    }

    showToast(
      newStatus === 'temporarily_given'
        ? "Kitob 'Vaqtincha berilgan' deb belgilandi"
        : newStatus === 'swapped'
          ? "Kitob 'Almashildi' deb belgilandi"
          : 'Kitob yana faol holatga qaytarildi',
      'success',
    );
  };

  // Direct activate book handler for ProfileTab
  const handleActivateBook = async (bookId: string) => {
    const updated = books.map((b) => {
      if (b.id === bookId) {
        return {
          ...b,
          status: 'active' as BookStatus,
          loanInfo: undefined,
          isCompleted: false,
        };
      }
      return b;
    });

    try { await booksService.updateBookStatus(bookId, 'active'); } catch {
      showToast('O‘zgarish saqlanmadi. Faol so‘rovlarni tekshiring.', 'error');
      return;
    }
    persistBooks(updated);

    if (selectedBook && selectedBook.id === bookId) {
      setSelectedBook((prev) =>
        prev
          ? {
              ...prev,
              status: 'active',
              loanInfo: undefined,
              isCompleted: false,
            }
          : null,
      );
    }

    showToast("Kitob faollashtirildi va ro'yxatga qaytarildi", 'success');
  };

  // Open public reader profile page
  const handleOpenUserProfile = (userId: string) => {
    router.push(`/user/${userId}`);
  };

  // Open book details page
  const handleOpenDetail = useCallback(
    (book: Book) => {
      router.push(`/book/${book.id}${saved ? '?from=wishlist' : ''}`);
    },
    [router, saved],
  );

  // Start in-app chat with book owner
  const handleStartChatFromDetail = (book: Book) => {
    if (!user) {
      openAuthModal('Kitob egasiga xabar yozish uchun tizimga kiring');
      return;
    }
    const threadId = startConversation(book);
    router.push(`/messages?thread=${threadId}`);
  };

  // Guarded handler for opening Add Book page: anyone across Uzbekistan can list
  const handleOpenAddBookModal = useCallback(() => {
    if (!user) {
      openAuthModal("Kitob almashish va e'lon joylash uchun profilingizga kiring");
      return;
    }

    if (!user.contact || user.contact.includes('@') || !hasValidPhone) {
      openPhonePrompt('Kitob eʼlonini joylashtirish uchun telefon raqamingizni kiritish majburiy!');
      return;
    }

    router.push(feedFilter==='all'?'/add-book':'/add-book?section='+feedFilter);
  }, [user, openAuthModal, openPhonePrompt, hasValidPhone, router,feedFilter]);

  // Handle Geolocation permission
  const handleAllowGeo = (coords: { lat: number; lng: number }) => {
    setUserCoordinates(coords);
    setIsGeoPromptOpen(false);
    try {
      sessionStorage.setItem(SESSION_GEO_COORDS_KEY, JSON.stringify(coords));
      localStorage.setItem(STORAGE_GEO_DISMISSED_KEY, 'true');
    } catch {
      // ignore
    }
    showToast('Joylashuvingiz aniqlandi! Masofalar xaritada koʻrsatiladi.', 'success');
  };

  const handleSkipGeo = () => {
    setIsGeoPromptOpen(false);
    try {
      localStorage.setItem(STORAGE_GEO_DISMISSED_KEY, 'true');
    } catch {
      // ignore
    }
    // No fabricated distance when the reader declines location access.
  };

  // Filtered books based on currentTab, search, feedFilter
  const filteredBooks = useMemo(() => {
    let list = Array.isArray(books) ? books.filter(b=>b&&!blocked.includes(b.ownerId)) : [];

    // Filter by tab
    if (currentTab === 'saved') {
      list = list.filter((b) => b && b.id && savedBookIds.has(b.id));
    } else if (currentTab === 'my_listings') {
      list = list.filter((b) => b && user && b.ownerId === user.id);
    } else if (currentTab === 'home') {
      // Swapped / completed books MUST NOT appear in public catalog
      list = list.filter(isPublicBook);
    }

    // Filter by search query
    if (searchQuery && searchQuery.trim()) {
      const words=norm(searchQuery).split(' ').filter(Boolean)
      list=list.filter(b=>{
        const text=norm([b.title,b.author,b.category,bookAddress(b),b.ownerName].join(' '))
        return words.every(word=>text.includes(word))
      })
    }

    // Filter by feedFilter (only on home tab)
    if (currentTab === 'home' && feedFilter !== 'all') {
      list = list.filter((b) => {
        if (!b) return false;
        const type = b.swapTerm?.type || (b.type === 'gift' ? 'gift' : 'permanent');
        if(feedFilter==='permanent' && exchangeFilter!=='all' && (b.swapTerm?.exchangeMode||'permanent')!==exchangeFilter)return false;
        return type === feedFilter && b.status === 'active';
      });
    }

    if (currentTab === 'home') {
      if (effectiveCategory) list = list.filter(b => categoryOf(b) === effectiveCategory);
      if (effectiveCity) list = list.filter(b => cityOf(b) === effectiveCity);
      if (effectiveCondition) list = list.filter(b => conditionOf(b) === effectiveCondition);
      const distance = (b: Book) => {
        const coords = bookCoordinates(b);
        return coords && userCoordinates
          ? calculateDistanceKm(userCoordinates.lat,userCoordinates.lng,coords.lat,coords.lng) : Infinity;
      };
      if (effectiveDistance) list = list.filter(b=>distance(b)<=Number(effectiveDistance));
      const created = (b:Book) => Date.parse(b.createdAt || '') || 0;
      if(effectiveSort==='low'||effectiveSort==='high'){
        const direction=effectiveSort==='low'?1:-1;
        list.sort((a,b)=>direction*((a.swapTerm.priceUZS||0)-(b.swapTerm.priceUZS||0)));
      }else if(effectiveSort==='popular'){
        list.sort((a,b)=>(counts[b.id]||0)-(counts[a.id]||0)||created(b)-created(a));
      }else if(effectiveSort==='personal'){
        list.sort((a,b)=>score(b,user)-score(a,user)||created(b)-created(a));
      }else if (effectiveSort === 'title' || effectiveSort === 'title-desc') {
        const direction = effectiveSort === 'title' ? 1 : -1;
        list.sort((a,b) => direction * (a.title || '').localeCompare(b.title || '', 'uz'));
      } else if (effectiveSort === 'oldest') {
        list.sort((a,b) => created(a)-created(b));
      } else if (effectiveSort === 'latest' || !showDistance) {
        list.sort((a,b) => created(b)-created(a));
      } else {
        list.sort((a,b) => (distance(a)-distance(b)) || created(b)-created(a));
      }
    }

    return list;
  }, [books, counts, blocked, currentTab, savedBookIds, user, searchQuery, feedFilter, exchangeFilter, effectiveCategory, effectiveCity, effectiveCondition, effectiveDistance, effectiveSort, showDistance, userCoordinates]);

  // Counts
  const autocompleteSuggestions = searchQuery.trim() ? filteredBooks.slice(0, 6) : [];

  const myListings = useMemo(() => {
    return (Array.isArray(books) ? books : []).filter((b) => b && user && b.ownerId === user.id);
  }, [books, user]);

  const swappedListingsCount = useMemo(() => {
    return myListings.filter((b) => b && (b.status === 'swapped' || b.isCompleted)).length;
  }, [myListings]);

  const searchBar = (
    <div
      className="catalog-search relative mb-4"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setIsSearchFocused(false);
      }}
      onKeyDown={(e) => {
        const field = e.currentTarget.querySelector('input');
        if (e.key === 'Escape') {
          field?.focus({preventScroll:true});
          setIsSearchFocused(false);
        }
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const choices = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('#book-suggestions button'));
        if (!choices.length) return;
        e.preventDefault();
        const current = choices.findIndex(item => item === e.target);
        const next = current + (e.key === 'ArrowDown' ? 1 : -1);
        (choices[next] || field)?.focus();
      }}
    >
      <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-stone-400 dark:text-zinc-400" />
      <input
        aria-label="Kitob yoki muallifni qidirish"
        id="search-input"
        type="text"
        value={searchQuery}
        onKeyDown={(e) => {
          if(e.key==='Enter')search(e.currentTarget.value);
          if (e.key === 'Escape' || e.key === 'Enter') setIsSearchFocused(false);
        }}
        onFocus={() => setIsSearchFocused(true)}
        onChange={(e) => {
          setIsSearchFocused(true);
          setSearchQuery(e.target.value);
        }}
        placeholder={saved ? 'Saqlanganlardan qidirish' : 'Kitob yoki muallif nomi'}
        className="w-full pl-10 pr-10 py-3 rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200/90 dark:border-zinc-800 shadow-sm text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder-stone-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-[#1B241D] dark:focus:ring-stone-400 dark:focus:border-stone-400 transition-all"
      />
      {searchQuery && (
        <button
          aria-label="Qidiruvni tozalash"
          onClick={e => { setSearchQuery(''); e.currentTarget.parentElement?.querySelector('input')?.focus(); }}
          className="absolute right-3.5 top-3.5 p-0.5 rounded-full text-stone-400 hover:text-stone-600 dark:text-zinc-400 dark:hover:text-stone-200"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {/* Instant Live Autocomplete Dropdown */}
      {isSearchFocused && searchQuery.trim().length > 0 && autocompleteSuggestions.length > 0 && (
        <div
          id="book-suggestions" className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-zinc-900 border border-stone-200/90 dark:border-zinc-800 rounded-2xl shadow-2xl p-2 z-40 animate-in fade-in duration-150 overflow-hidden"
          onMouseDown={(e) => e.preventDefault()}
        >
          <div className="px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider text-stone-400 dark:text-zinc-500 border-b border-stone-100 dark:border-zinc-800">
            Mos kitoblar ({autocompleteSuggestions.length})
          </div>
          <div className="divide-y divide-stone-100 dark:divide-zinc-800/60 max-h-72 overflow-y-auto">
            {autocompleteSuggestions.map((suggestion) => (
              <button
                type="button"
                key={suggestion.id}
                onClick={() => {
                  search(suggestion.title);setSearchQuery(suggestion.title);
                  setIsSearchFocused(false);
                  handleOpenDetail(suggestion);
                }}
                className="w-full text-left flex items-center gap-3 p-2.5 rounded-xl hover:bg-stone-50 dark:hover:bg-zinc-850 cursor-pointer transition-colors group"
              >
                <div className="w-9 h-12 rounded-lg overflow-hidden bg-stone-100 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 shrink-0">
                  {suggestion.coverUrl && !suggestion.coverUrl.includes('unsplash.com') ? (
                    <KittoImage width={96} height={128}
                      src={suggestion.coverUrl}
                      alt={suggestion.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-400">
                      <BookOpen className="w-4 h-4" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <div className="font-sans font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100 group-hover:text-teal-700 dark:group-hover:text-teal-400 truncate">
                    {suggestion.title}
                  </div>
                  <div className="text-[11px] text-stone-500 dark:text-zinc-400 truncate">
                    {suggestion.author} • {suggestion.category}
                  </div>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-stone-100 dark:bg-zinc-800 text-stone-600 dark:text-stone-300 shrink-0">
                  {listingNames[suggestion.swapTerm?.type || 'permanent']}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F2E9] dark:bg-stone-950 text-stone-900 dark:text-stone-100 transition-colors duration-200">
      <div className="flex flex-col flex-1 min-h-screen">
        {/* Geolocation Banner / Prompt */}
        <GeolocationPrompt isOpen={isGeoPromptOpen} onAllow={handleAllowGeo} onSkip={handleSkipGeo} />

        {saved ? <PageBar title="Mening javonim" /> : <Header
          mobileTitle={kind ? sections[kind][0] : effectiveCategory || "Barcha kitoblar"}
          publish={kind?handleOpenAddBookModal:undefined}
          publishLabel={kind?sections[kind][2]:undefined}
          darkMode={isDark}
          onToggleTheme={toggleTheme}
          currentTab={currentTab}
          onSelectTab={(tab) => {
            if (tab === 'profile') {
              router.push('/cabinet');
              return;
            }
            if (tab === 'messages') {
              router.push('/messages');
              return;
            }
            if (tab === 'my_listings') {
              router.push('/wishlist?tab=my_books');
              return;
            }
            if (tab === 'saved') {
              router.push('/wishlist?tab=saved');
              return;
            }
            if (tab === 'home' && saved) return router.push('/catalog');
            if (tab === 'home') {
              setSearchQuery('');
              setFeedFilter('all');
            }
            setCurrentTab(tab);
          }}
          myListingsCount={myListings.length}
          unreadChatCount={totalUnreadCount}
          onOpenSupport={() => setIsSupportModalOpen(true)}
        />}

        {/* Main Content Area */}
        <main className="catalog flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 sm:pb-16">
          {saved && (
            <div className="exchange-choice library-switch">
              <div role="group" aria-label="Mening javonim">
                <button type="button" aria-pressed={mine} onClick={() => router.replace('/wishlist?tab=my_books')}>
                  <BookCopy size={16} aria-hidden /><span className="sm:hidden">Kitoblarim</span><span className="hidden sm:inline">Mening kitoblarim</span>
                </button>
                <button type="button" aria-pressed={reading} onClick={() => router.replace('/wishlist?tab=reading')}>
                  <BookOpen size={16} aria-hidden /> Mutolaa
                </button>
                <button type="button" aria-pressed={bookmarks} onClick={() => router.replace('/wishlist?tab=saved')}>
                  <Bookmark size={16} aria-hidden /> Saqlanganlar
                </button>
                <button type="button" aria-pressed={requests} onClick={() => router.replace('/wishlist?tab=requests')}>
                  <Inbox size={16} aria-hidden /> So‘rovlarim
                </button>
              </div>
            </div>
          )}
          {requests ? (
            !user ? <button className="rounded-xl bg-[var(--wash)] px-5 py-3" onClick={() => openAuthModal()}>Tizimga kirish</button>
            : connected ? <Requests key={user.id} uid={user.id} />
            : <p role="status">Serverga ulanish sozlanmagan.</p>
          ) : mine ? (
            !user ? <button className="rounded-xl bg-[var(--wash)] px-5 py-3" onClick={() => openAuthModal()}>Tizimga kirish</button>
            : loadFailed ? <button className="rounded-xl bg-[var(--wash)] px-5 py-3" onClick={() => window.location.reload()}>Qayta yuklash</button>
            : <MyBooks myBooks={myListings} loading={isLoadingBooks} onDelete={handleDeleteBook}/>
          ) : saved && reading ? (
            <ReadingList items={history.items} books={books.filter(b => !blocked.includes(b.ownerId))}
              change={change} open={handleOpenDetail} />
          ) : currentTab === 'profile' ? (
            <ProfileTab
              myListingsCount={myListings.length}
              swappedCount={swappedListingsCount}
              savedCount={savedBookIds.size}
              onGoToMyListings={() => router.push('/wishlist?tab=my_books')}
              onGoToSaved={() => router.push('/wishlist?tab=saved')}
              myBooks={myListings}
              onActivateBook={handleActivateBook}
              onOpenBookDetail={handleOpenDetail}
              onOpenAddModal={handleOpenAddBookModal}
              onOpenSupport={() => setIsSupportModalOpen(true)}
            />
          ) : currentTab === 'messages' ? (
            /* Messages Tab View */
            <MessagesTab
              onOpenBookDetail={(bookId) => {
                const b = books.find((x) => x.id === bookId);
                if (b) handleOpenDetail(b);
              }}
              onGoToFeed={() => router.push('/catalog?all=1')}
              onOpenUserProfile={handleOpenUserProfile}
              onOpenAddModal={handleOpenAddBookModal}
              books={books}
            />
          ) : (
            /* Feed, Saved, or My Listings Tab */
            <>
              {/* Editorial Tab Header */}
              <section className="discover">
                {!saved && <div className="catalog-heading">
                  <div className="menu-title">
                    <BackLink compact fallback="/catalog" />
                    <div>
                      <h1 className="font-sans text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100">
                        {currentTab === 'home' && (kind?sections[kind][0]:effectiveCategory||'Barcha kitoblar')}
                        {currentTab === 'saved' && 'Saqlangan e’lonlar'}
                        {currentTab === 'my_listings' && 'Eʼlonlarim'}
                      </h1>
                      {currentTab === 'my_listings' && <p className="text-xs sm:text-sm text-stone-500 dark:text-zinc-400 mt-1">

                        {currentTab === 'my_listings' &&
                          'Joylangan barcha faol, vaqtincha berilgan va almashilgan kitoblar'}
                      </p>}
                    </div>
                  </div>
                </div>}

                {!saved && searchBar}
                {!saved && !searchQuery && history.queries.length>0 && <details className="reader">
                  <summary>Qidiruv tarixi</summary>
                  {history.queries.map(q=><button key={q} onClick={()=>setSearchQuery(q)}>{q}</button>)}
                  <button onClick={()=>change(d=>({...d,queries:[]}))}>Tozalash</button>
                </details>}
              </section>
              {saved && (savedBookIds.size > 0 || searchQuery) && searchBar}

              {!saved && <Sections selected={feedFilter} choose={setFeedFilter} />}
              {kind==='permanent' && <div className="exchange-choice" role="group" aria-label="Almashuv turi">
                <div>
                {(['all','permanent','temporary'] as const).map((value,i)=><button type="button" key={value} aria-pressed={exchangeFilter===value} onClick={()=>setExchangeFilter(value)}>{['Barcha almashuvlar','Doimiy','Vaqtinchalik'][i]}</button>)}
                </div>
              </div>}
              {kind === 'permanent' && (
                <div className="listing-tools">
                  <Link href="/messages">Almashuv takliflari</Link>
                </div>
              )}
              {/* Compact controls stay above results; advanced options expand on demand. */}
              {!isLoadingBooks && !loadFailed && !(saved && !filteredBooks.length) && (
                <section className="kit-results-tools" aria-label="Katalog boshqaruvlari">
                  <div className="kit-results-row">
                    <div className="flex flex-wrap items-center gap-2">
                      {!saved && feedFilter!=='all' && <button type="button" id="filter-all" className="all-books" onClick={()=>setFeedFilter('all')}>Barchasi</button>}
                    <p aria-live="polite"><strong>{filteredBooks.length}</strong> ta kitob {searchQuery || feedFilter !== 'all' || advancedCount ? 'topildi' : 'mavjud'}</p>
                    </div>
                    <div className="kit-results-actions">
                      {filteredBooks.length > 0 && (advancedCount > 0 || effectiveSort !== 'recommended') && (
                        <button type="button" onClick={resetFilters} className="kit-clear-filters">Tozalash</button>
                      )}
                      {currentTab === 'home' && hasAdvanced && (
                        <button id="catalog-filters-toggle" type="button" aria-expanded={advancedOpen} aria-controls="catalog-advanced-filters" onClick={()=>setAdvancedOpen(!advancedOpen)} className="kit-secondary-button">
                          <SlidersHorizontal size={17}/> Filtrlar{advancedCount > 0 && <b className="kit-filter-count">{advancedCount}</b>} <ChevronDown size={16} className={advancedOpen?'rotate-180':''}/>
                        </button>
                      )}
                    </div>
                  </div>
                  {currentTab === 'home' && hasAdvanced && advancedOpen && (
                    <div id="catalog-advanced-filters" className="kit-filter-panel">
                      <label><span>Janr</span><select id="catalog-category" value={effectiveCategory} onChange={e=>{
                        setCategoryFilter(e.target.value);
                        if(initialGenre){
                          const url=new URL(window.location.href);
                          if(e.target.value)url.searchParams.set('genre',e.target.value);
                          else {url.searchParams.delete('genre');url.searchParams.set('all','1')}
                          window.history.replaceState(window.history.state,'',url);
                        }
                      }}><option value="">Barcha janrlar</option>{options.categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
                      <label><span>Hudud</span><select id="catalog-city" value={effectiveCity} onChange={e=>setCityFilter(e.target.value)}><option value="">Barcha hududlar</option>{UZBEKISTAN_REGIONS.map(r=><option key={r.id} value={r.name}>{r.name}</option>)}</select></label>
                      <label><span>Kitob holati</span><select id="catalog-condition" value={effectiveCondition} onChange={e=>setConditionFilter(e.target.value)}><option value="">Barcha holatlar</option>{options.conditions.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
                      {showDistance && <label><span>Masofa</span><select id="catalog-distance" value={effectiveDistance} onChange={e=>setDistanceFilter(e.target.value)}><option value="">Istalgan masofa</option>{[5,25,100].map(km=><option key={km} value={km}>{km} km gacha</option>)}</select></label>}
                      <label><span>Tartiblash</span><select id="catalog-sort" value={effectiveSort} onChange={e=>setCatalogSort(e.target.value as CatalogSort)}><option value="recommended">{showDistance?'Eng yaqin':'Eng yangi'}</option>{showDistance && <option value="latest">Eng yangi</option>}{connected&&<option value="popular">Eng ko‘p saqlangan</option>}{user&&<option value="personal">Siz uchun</option>}{(kind==='sale'||kind==='rent')&&<><option value="low">Avval arzonlari</option><option value="high">Avval qimmatlari</option></>}<option value="oldest">Eng eski</option><option value="title">Nomi bo‘yicha A–Z</option><option value="title-desc">Nomi bo‘yicha Z–A</option></select></label>
                    </div>
                  )}
                </section>
              )}

              {/* Book Grid, Skeleton, or Clean Production Empty State */}
              {loadFailed ? (
                <div className="empty-panel text-center" role="alert">
                  <p>Kitoblarni yuklab bo‘lmadi.</p>
                  <button
                    className="bg-teal-700 text-white mt-3 px-5 py-3"
                    onClick={() => window.location.reload()}
                  >
                    Qayta urinish
                  </button>
                </div>
              ) : isLoadingBooks ? (
                <BookGridSkeleton count={8} />
              ) : filteredBooks.length > 0 && currentTab !== 'my_listings' ? (
                <div className="market-grid feed-results">
                  {filteredBooks.map(book => (
                    <MarketCard key={book.id} book={book}
                      href={`/book/${encodeURIComponent(book.id)}${saved ? '?from=wishlist' : ''}`}
                      saved={savedBookIds.has(book.id)} onSave={handleToggleSave} />
                  ))}
                </div>
              ) : filteredBooks.length > 0 ? (
                <div className="feed-results grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {filteredBooks.map((book) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      onClick={handleOpenDetail}
                      onToggleSave={handleToggleSave}
                      isSaved={savedBookIds.has(book.id)}
                      isMyListing={currentTab === 'my_listings'}
                      onToggleStatus={handleToggleStatus}
                      onDeleteBook={handleDeleteBook}
                      userCoordinates={userCoordinates}
                      onOpenUserProfile={handleOpenUserProfile}
                      onOpenSwapModal={handleOpenSwapModal}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  tab={currentTab}
                  isTotalEmpty={feedFilter==='all' && !searchQuery && books.length === 0 && currentTab === 'home'}
                  sectionName={feedFilter==='all'?undefined:listingNames[feedFilter]}
                  onResetFilters={resetFilters}
                  onOpenAddModal={handleOpenAddBookModal}
                  onGoToFeed={() => router.push('/catalog?all=1')}
                  onOpenAuthModal={() => openAuthModal('Kitob joylash uchun tizimga kiring')}
                  isAuthenticated={!!user}
                  searchQuery={searchQuery}
                />
              )}
            </>
          )}
          {bookmarks && <Library books={books.filter(b=>!blocked.includes(b.ownerId))}/> }
        </main>


        {/* Bottom Navigation for Mobile */}
        <BottomNav unreadChatCount={totalUnreadCount} publish={kind ? handleOpenAddBookModal : undefined} />
      </div>

      {/* Book Detail Modal */}
      <BookDetailModal
        book={selectedBook}
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        onToggleSave={handleToggleSave}
        onDeleteBook={handleDeleteBook}
        onToggleComplete={handleToggleStatus}
        onStartChat={handleStartChatFromDetail}
        onGoToMyListings={() => router.push('/wishlist?tab=my_books')}
        onOpenUserProfile={handleOpenUserProfile}
        onOpenSwapModal={handleOpenSwapModal}
        isSaved={selectedBook ? savedBookIds.has(selectedBook.id) : false}
        userCoordinates={userCoordinates}
      />

      {/* Add Book Modal */}
      <AddBookModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddBook={handleAddBook}
      />

      {/* Regional Waitlist / City Selector Modal */}
      <CitySelectorModal
        isOpen={isCityModalOpen}
        onClose={() => setIsCityModalOpen(false)}
        isOutsideTashkent={isOutsideTashkent}
      />

      {/* Region Restriction Modal (Outside Tashkent Guard) */}
      <RegionRestrictionModal
        isOpen={isRegionBlockedModalOpen}
        onClose={() => setIsRegionBlockedModalOpen(false)}
        onOpenVoting={() => setIsCityModalOpen(true)}
        userCoordinates={userCoordinates}
      />

      {/* Support / Feedback Modal */}
      <SupportModal isOpen={isSupportModalOpen} onClose={() => setIsSupportModalOpen(false)} />

      {/* Dual-Catalog Peer-to-Peer Swap Request Modal */}
      <SwapRequestModal
        isOpen={isSwapModalOpen}
        onClose={() => setIsSwapModalOpen(false)}
        targetBook={swapModalTargetBook}
        allBooks={books}
        onOpenAddModal={() => {
          if (swapModalTargetBook) {
            setPendingSwapTargetBook(swapModalTargetBook);
          }
          setIsSwapModalOpen(false);
          handleOpenAddBookModal();
        }}
        onSwapSubmitted={() => {
          setIsDetailModalOpen(false);
          router.push('/messages');
        }}
      />
    </div>
  );
}
