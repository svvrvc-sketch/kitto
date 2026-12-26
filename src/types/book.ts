export type AppTab = 'home' | 'saved' | 'messages' | 'my_listings' | 'profile';

export type SwapType = 'sale' | 'rent' | 'temporary' | 'permanent' | 'gift';
export type DurationPreset = '1_week' | '2_weeks' | '1_month' | 'until_finished';

export type ExchangeMode = 'permanent' | 'temporary';
export interface SwapTerm {
  // 'permanent' is the existing exchange section. 'temporary' at the
  // section level is a free loan, without a second book.
  exchangeMode?: ExchangeMode;
  type: SwapType;
  priceUZS?: number;
  durationPreset?: DurationPreset; // Used when type === 'temporary'
  durationLabel: string;           // e.g., "2 haftaga o'qishga", "Doimiy almashuv", "Bepul sovg'a"
  returnConditionNote?: string;    // Optional note from owner
  durationWeeks?: number;          // Backward compatibility
  customDurationText?: string;     // Backward compatibility
}

export interface BookLocation {
  lat: number;
  lng: number;
  addressText: string;             // Selected public meeting area
  coordinatesConfirmed?: boolean; // False when a map pin was not selected
}

export type BookCondition = 'yangi' | 'yaxshi' | 'oʻqilgan' | string;
export type BookType = 'swap' | 'gift';

export interface BookLoanInfo {
  lentAt: string;                // ISO timestamp
  dueAt: string;                 // ISO timestamp calculated from durationPreset
  lentToUserId?: string;
  lentToUserName?: string;
  handoverConfirmedAt?: string;
  handoverQrCode?: string;
}

export type BookStatus = 'in_exchange' | 'active' | 'temporarily_given' | 'swapped' | 'reserved' | 'borrowed';

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  condition: BookCondition;
  description?: string;
  coverUrl?: string;
  ownerId: string;
  ownerName: string;
  ownerContact: string;
  ownerTrustScore?: number;        // Ishonch bali
  ownerIsTrusted?: boolean;        // Ishonchli kitobxon
  city: string;                    // Default: "O‘zbekiston"
  location: BookLocation;
  swapTerm: SwapTerm;
  status: BookStatus;
  loanInfo?: BookLoanInfo;
  ownerFavoriteGenres?: string[];
  ownerWishlist?: string[];
  createdAt: string;

  // Backward-compatible fields
  type?: BookType;
  ownerCity?: string;
  exactLocation?: string;
  coordinates?: { lat: number; lng: number };
  telegramUsername?: string;
  wishlist?: string;
  genre?: string;
  isCompleted?: boolean;
  viewsCount?: number;
}

export type FeedFilterType = 'all' | SwapType;
export type FilterType = 'all' | 'swap' | 'gift' | 'temporary' | 'permanent';
