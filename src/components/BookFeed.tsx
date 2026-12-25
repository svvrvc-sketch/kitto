/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { Library,useReader } from './Reader';
import { useBlocks } from './Trust';
import { score } from '@/lib/reader';
import { supabase as readerDb,isSupabaseConfigured as connected } from '@/lib/supabase';
import { WishlistTitles } from '@/components/WishlistTitles';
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
import { Footer } from '@/components/Footer';
import { CitySelectorModal } from '@/components/CitySelectorModal';
import { ProfileTab } from '@/components/ProfileTab';
import { MessagesTab } from '@/components/MessagesTab';
import { UserProfileModal } from '@/components/UserProfileModal';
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
import { Search, X, Clock, ArrowLeftRight, ArrowLeft, Gift, BookOpen, SlidersHorizontal, ChevronDown } from 'lucide-react';

const SESSION_GEO_COORDS_KEY = 'kitto_user_coords';
const STORAGE_GEO_DISMISSED_KEY = 'kitto_geo_prompt_dismissed';

type CatalogSort = 'popular' | 'personal' | 'recommended' | 'latest' | 'oldest' | 'title' | 'title-desc';
const categoryOf = (b: Book) => normalizeBookCategory(b.category || b.genre);
const cityOf = bookRegion;
const conditionOf = (b: Book) => b.condition ? formatBookCondition(b.condition) : '';
const CONDITIONS = ['Yangi', "A'lo holatda", "O'qilgan (yaxshi)", "O'rtacha"];
const isPublicBook = (b: Book) => b.status !== 'swapped' && !b.isCompleted && (b as { is_available?: boolean }).is_available !== false && (b as { isAvailable?: boolean }).isAvailable !== false;

export function BookFeed({ saved = false }: { saved?: boolean }) {
  const router = useRouter();
  const blocked=useBlocks();
  const {data:history,change,search}=useReader();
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
  const [feedFilter, setFeedFilter] = useState<FeedFilterType>('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [conditionFilter, setConditionFilter] = useState('');
  const [distanceFilter, setDistanceFilter] = useState('');
  const [catalogSort, setCatalogSort] = useState<CatalogSort>('recommended');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const resetFilters = () => {
    setSearchQuery(''); setFeedFilter('all'); setCategoryFilter(''); setCityFilter('');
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
  const effectiveCategory = hasAdvanced ? categoryFilter : '';
  const effectiveCity = hasAdvanced ? cityFilter : '';
  const effectiveCondition = hasAdvanced ? conditionFilter : '';
  const effectiveDistance = hasAdvanced && showDistance ? distanceFilter : '';
  const effectiveSort = hasAdvanced ? catalogSort : 'recommended';
  const advancedCount = [effectiveCategory,effectiveCity,effectiveCondition,effectiveDistance].filter(Boolean).length;
  useEffect(()=>{
    if (!hasAdvanced) {
      setAdvancedOpen(false);setCategoryFilter('');setCityFilter('');setConditionFilter('');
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
  const [selectedProfileUserId, setSelectedProfileUserId] = useState<string | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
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
      if (targetBook.swapTerm?.type === 'gift' || targetBook.type === 'gift') {
        if (!user) {
          openAuthModal('Kitobni bepul qabul qilish uchun tizimga kiring');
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
  }, [saved]);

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
  }, [saved]);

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
  const handleAddBook = (newBook: Book) => {
    const updated = [newBook, ...books.filter((b) => b.id !== newBook.id)];
    persistBooks(updated);
    booksService.addBook(newBook).catch((err) => {
      console.warn('Failed to sync book to Supabase:', err);
    });

    if (pendingSwapTargetBook) {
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

    showToast(`"${newBook.title}" e'lon qilindi!`, 'success');
    setSelectedBook(newBook);
    setIsDetailModalOpen(true);
  };

  // Delete book permanently & cleanup matching saved IDs
  const handleDeleteBook = (bookId: string) => {
    const updated = books.filter((b) => b.id !== bookId);
    persistBooks(updated);
    booksService.deleteBook(bookId).catch((err) => {
      console.warn('Failed to delete book on Supabase:', err);
    });

    save(bookId, true);

    if (selectedBook?.id === bookId) {
      setIsDetailModalOpen(false);
      setSelectedBook(null);
    }

    showToast("E'lon muvaffaqiyatli o'chirildi", 'info');
  };

  // Toggle book status (supports active <-> temporarily_given for temporary books, and active <-> swapped for permanent/gift)
  const handleToggleStatus = (bookId: string) => {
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

    persistBooks(updated);
    booksService.updateBookStatus(bookId, newStatus, newLoanInfo).catch((err) => {
      console.warn('Failed to update status on Supabase:', err);
    });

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
  const handleActivateBook = (bookId: string) => {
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

    persistBooks(updated);
    booksService.updateBookStatus(bookId, 'active').catch((err) => {
      console.warn('Failed to activate book on Supabase:', err);
    });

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

    router.push('/add-book');
  }, [user, openAuthModal, openPhonePrompt, hasValidPhone, router]);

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
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (b) =>
          b &&
          ((b.title && b.title.toLowerCase().includes(q)) ||
            (b.author && b.author.toLowerCase().includes(q)) ||
            (b.category && b.category.toLowerCase().includes(q)) ||
            bookAddress(b).toLowerCase().includes(q)),
      );
    }

    // Filter by feedFilter (only on home tab)
    if (currentTab === 'home' && feedFilter !== 'all') {
      list = list.filter((b) => {
        if (!b) return false;
        const type = b.swapTerm?.type || (b.type === 'gift' ? 'gift' : 'permanent');
        return type === feedFilter;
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
      if(effectiveSort==='popular'){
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
  }, [books, counts, blocked, currentTab, savedBookIds, user, searchQuery, feedFilter, effectiveCategory, effectiveCity, effectiveCondition, effectiveDistance, effectiveSort, showDistance, userCoordinates]);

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
                    <img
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
                  {suggestion.swapTerm?.type === 'gift'
                    ? 'Sovgʻa'
                    : suggestion.swapTerm?.type === 'temporary'
                      ? 'Vaqtincha'
                      : 'Almashuv'}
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

        {/* Main Header with Region location trigger */}
        <Header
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
              router.push('/cabinet?tab=my_books');
              return;
            }
            if (tab === 'saved') {
              router.push('/wishlist');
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
        />

        {/* Main Content Area */}
        <main className="catalog flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 sm:pb-16">
          {/* Profile Tab View (Shaxsiy Kabinet) */}
          {currentTab === 'profile' ? (
            <ProfileTab
              myListingsCount={myListings.length}
              swappedCount={swappedListingsCount}
              savedCount={savedBookIds.size}
              onGoToMyListings={() => router.push('/cabinet?tab=my_books')}
              onGoToSaved={() => router.push('/wishlist')}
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
              onGoToFeed={() => router.push('/catalog')}
              onOpenUserProfile={handleOpenUserProfile}
              onOpenAddModal={handleOpenAddBookModal}
              books={books}
            />
          ) : (
            /* Feed, Saved, or My Listings Tab */
            <>
              {/* Editorial Tab Header */}
              <section className="discover">
                <div className={saved ? 'catalog-heading' : 'catalog-heading mb-5'}>
                  {/* Breadcrumb Navigation */}
                  <div className="mb-3 flex items-center gap-2 text-xs font-semibold">
                    <Link
                      href="/"
                      className="hover:text-teal-600 transition-colors flex items-center gap-1.5 text-stone-500 dark:text-stone-400"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Bosh sahifa</span>
                    </Link>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="font-sans text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100">
                        {currentTab === 'home' && 'Kitoblar katalogi'}
                        {currentTab === 'saved' && 'Istaklar'}
                        {currentTab === 'my_listings' && 'Eʼlonlarim'}
                      </h1>
                      <p className="text-xs sm:text-sm text-stone-500 dark:text-zinc-400 mt-1">
                        {currentTab === 'home' && 'Kitobni tanlang va egasiga yozing.'}
                        {currentTab === 'saved' && 'O‘qimoqchi bo‘lgan kitoblaringiz va saqlangan e’lonlar.'}
                        {currentTab === 'my_listings' &&
                          'Joylangan barcha faol, vaqtincha berilgan va almashilgan kitoblar'}
                      </p>
                    </div>
                  </div>
                </div>

                {!saved && searchBar}
                {!saved && !searchQuery && history.queries.length>0 && <details className="reader">
                  <summary>Qidiruv tarixi</summary>
                  {history.queries.map(q=><button key={q} onClick={()=>setSearchQuery(q)}>{q}</button>)}
                  <button onClick={()=>change(d=>({...d,queries:[]}))}>Tozalash</button>
                </details>}
              </section>
              {saved && (
                <>
                  <WishlistTitles />
                  <Library books={books.filter(b=>!blocked.includes(b.ownerId))}/>
                  <h2 className="text-2xl mt-7 mb-1">Saqlangan e’lonlar</h2>
                  <p className="text-sm text-stone-500 mb-4">Xatcho‘plar shu brauzerda saqlanadi.</p>
                </>
              )}
              {saved && (savedBookIds.size > 0 || searchQuery) && searchBar}

              {/* Horizontal Filter Pills (Only on Home Feed) */}
              {currentTab === 'home' && (
                <div className="catalog-types flex items-center gap-1.5 overflow-x-auto pb-2 mb-4 scrollbar-none">
                  <button
                    id="filter-all"
                    aria-pressed={feedFilter === 'all'}
                    onClick={() => setFeedFilter('all')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 active:scale-[0.98] border ${
                      feedFilter === 'all'
                        ? 'bg-teal-700 text-white border-teal-600 shadow-xs'
                        : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:border-teal-400 dark:hover:border-teal-500/40'
                    }`}
                  >
                    Barchasi
                  </button>

                  <button
                    id="filter-temporary"
                    aria-pressed={feedFilter === 'temporary'}
                    onClick={() => setFeedFilter('temporary')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all duration-200 active:scale-[0.98] border ${
                      feedFilter === 'temporary'
                        ? 'bg-teal-700 text-white border-teal-600 shadow-xs'
                        : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:border-teal-400 dark:hover:border-teal-500/40'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Vaqtincha</span>
                  </button>

                  <button
                    id="filter-permanent"
                    aria-pressed={feedFilter === 'permanent'}
                    onClick={() => setFeedFilter('permanent')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all duration-200 active:scale-[0.98] border ${
                      feedFilter === 'permanent'
                        ? 'bg-teal-700 text-white border-teal-600 shadow-xs'
                        : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:border-teal-400 dark:hover:border-teal-500/40'
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>Doimiy</span>
                  </button>

                  <button
                    id="filter-gift"
                    aria-pressed={feedFilter === 'gift'}
                    onClick={() => setFeedFilter('gift')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all duration-200 active:scale-[0.98] border ${
                      feedFilter === 'gift'
                        ? 'bg-teal-700 text-white border-teal-600 shadow-xs'
                        : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:border-teal-400 dark:hover:border-teal-500/40'
                    }`}
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>Hadya</span>
                  </button>
                </div>
              )}

              {/* Compact controls stay above results; advanced options expand on demand. */}
              {!isLoadingBooks && !loadFailed && !(saved && !filteredBooks.length) && (
                <section className="kit-results-tools" aria-label="Katalog boshqaruvlari">
                  <div className="kit-results-row">
                    <p aria-live="polite"><strong>{filteredBooks.length}</strong> ta kitob {searchQuery || feedFilter !== 'all' || advancedCount ? 'topildi' : 'mavjud'}</p>
                    <div className="kit-results-actions">
                      {filteredBooks.length > 0 && (feedFilter !== 'all' || advancedCount > 0 || effectiveSort !== 'recommended') && (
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
                      <label><span>Janr</span><select id="catalog-category" value={effectiveCategory} onChange={e=>setCategoryFilter(e.target.value)}><option value="">Barcha janrlar</option>{options.categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
                      <label><span>Hudud</span><select id="catalog-city" value={effectiveCity} onChange={e=>setCityFilter(e.target.value)}><option value="">Barcha hududlar</option>{UZBEKISTAN_REGIONS.map(r=><option key={r.id} value={r.name}>{r.name}</option>)}</select></label>
                      <label><span>Kitob holati</span><select id="catalog-condition" value={effectiveCondition} onChange={e=>setConditionFilter(e.target.value)}><option value="">Barcha holatlar</option>{options.conditions.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
                      {showDistance && <label><span>Masofa</span><select id="catalog-distance" value={effectiveDistance} onChange={e=>setDistanceFilter(e.target.value)}><option value="">Istalgan masofa</option>{[5,25,100].map(km=><option key={km} value={km}>{km} km gacha</option>)}</select></label>}
                      <label><span>Tartiblash</span><select id="catalog-sort" value={effectiveSort} onChange={e=>setCatalogSort(e.target.value as CatalogSort)}><option value="recommended">{showDistance?'Eng yaqin':'Eng yangi'}</option>{showDistance && <option value="latest">Eng yangi</option>}{connected&&<option value="popular">Eng ko‘p saqlangan</option>}{user&&<option value="personal">Siz uchun</option>}<option value="oldest">Eng eski</option><option value="title">Nomi bo‘yicha A–Z</option><option value="title-desc">Nomi bo‘yicha Z–A</option></select></label>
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
                  isTotalEmpty={!searchQuery && books.length === 0 && currentTab === 'home'}
                  onResetFilters={resetFilters}
                  onOpenAddModal={handleOpenAddBookModal}
                  onGoToFeed={() => router.push('/catalog')}
                  onOpenAuthModal={() => openAuthModal('Kitob joylash uchun tizimga kiring')}
                  isAuthenticated={!!user}
                  searchQuery={searchQuery}
                />
              )}
            </>
          )}
        </main>

        {/* Website Footer */}
        <Footer />

        {/* Bottom Navigation for Mobile */}
        <BottomNav unreadChatCount={totalUnreadCount} />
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
        onGoToMyListings={() => router.push('/cabinet?tab=my_books')}
        onOpenUserProfile={handleOpenUserProfile}
        onOpenSwapModal={handleOpenSwapModal}
        isSaved={selectedBook ? savedBookIds.has(selectedBook.id) : false}
        userCoordinates={userCoordinates}
      />

      {/* Public User Profile Modal */}
      <UserProfileModal
        userId={selectedProfileUserId}
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onSelectBook={handleOpenDetail}
        currentUser={user}
        allBooks={books}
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
