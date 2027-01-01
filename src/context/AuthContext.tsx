/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { matchesLaunch, launchData } from '@/lib/telegram-launch';
import { UserProfile, AuthContextType } from '@/types/auth';
import { Book } from '@/types/book';
import { profilesService, booksService, STORAGE_USER_KEY } from '@/services/db';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { isValidUzbekPhone, formatUzbekPhone } from '@/utils/phone';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// 15 days in milliseconds = 15 * 24 * 60 * 60 * 1000
const FIFTEEN_DAYS_MS = 15 * 24 * 60 * 60 * 1000;
const LAST_ACTIVE_KEY = 'kitto_last_active_at';

const checkInactivityExpiration = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(LAST_ACTIVE_KEY);
    if (!raw) return false;
    const lastActive = parseInt(raw, 10);
    if (isNaN(lastActive)) return false;
    return Date.now() - lastActive > FIFTEEN_DAYS_MS;
  } catch {
    return false;
  }
};

const updateLastActive = () => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
  } catch {
    // ignore
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const revision = React.useRef(0);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const [isPhonePromptOpen, setIsPhonePromptOpen] = useState(false);
  const [phonePromptReason, setPhonePromptReason] = useState<string | null>(null);

  const clearUserStorage = () => {
    try {
      if (launchData()) return;
      localStorage.removeItem(STORAGE_USER_KEY);
      localStorage.removeItem('bookswap_user');
      localStorage.removeItem(LAST_ACTIVE_KEY);
      // Clear cookie used for middleware RBAC if present
      document.cookie = 'kitto_user_id=; path=/; max-age=0';
      document.cookie = 'kitto_user_role=; path=/; max-age=0';
    } catch {
      // ignore
    }
  };

  const persistUserStorage = (u: UserProfile) => {
    try {
      if (launchData()) return;
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(u));
      localStorage.setItem('bookswap_user', JSON.stringify(u));
      updateLastActive();
      // Set secure cookie for middleware check
      document.cookie = `kitto_user_id=${encodeURIComponent(u.id)}; path=/; max-age=1296000; SameSite=Lax`;
      document.cookie = `kitto_user_role=${encodeURIComponent(u.role || 'user')}; path=/; max-age=1296000; SameSite=Lax`;
    } catch (e) {
      console.warn('Storage save notice:', e);
    }
  };

  const syncSupabaseUser = useCallback(async (authUser: { id: string; email?: string; phone?: string; app_metadata?: Record<string, unknown>; user_metadata?: Record<string, any> }) => {
    try {
      const current = ++revision.current;
      if (!matchesLaunch(authUser.app_metadata)) {
        setUser(null);
        clearUserStorage();
        void supabase.auth.signOut({scope:'local'});
        return;
      }
      setUser(previous => previous?.id === authUser.id ? previous : null);
      const existing = await profilesService.getProfile(authUser.id);
      if (current !== revision.current) return;
      const fullName =
        existing?.name ||
        authUser.user_metadata?.full_name ||
        authUser.user_metadata?.name ||
        authUser.email?.split('@')[0] ||
        'Kitobxon';
      const googlePic =
        authUser.user_metadata?.avatar_url ||
        authUser.user_metadata?.picture ||
        existing?.google_avatar_url;
      const avatarUrl =
        existing?.avatar ||
        existing?.avatar_url ||
        googlePic ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fullName)}&backgroundColor=141413,27272a,3f3f46`;

      // Clean contact: NEVER set email as phone number!
      const metadata = authUser.app_metadata;
      const fromBot = Boolean(metadata?.kitto_telegram) && typeof metadata?.kitto_phone === 'string';
      let contactVal = '';
      if (fromBot) {
        contactVal = String(metadata?.kitto_phone);
        setIsPhonePromptOpen(false);
      } else if (existing?.contact && !existing.contact.includes('@') && isValidUzbekPhone(existing.contact)) {
        contactVal = existing.contact;
      } else if (authUser.phone && isValidUzbekPhone(authUser.phone)) {
        contactVal = authUser.phone;
      }

      const resolvedProfile: UserProfile = {
        id: authUser.id,
        name: fullName,
        contact: contactVal,
        email: fromBot ? existing?.email : authUser.email || existing?.email,
        city: existing?.city || 'O‘zbekiston',
        favoriteGenres: existing?.favoriteGenres || [],
        wishlistBooks: existing?.wishlistBooks || [],
        avatar: avatarUrl,
        avatar_url: avatarUrl,
        google_avatar_url: googlePic,
        age: existing?.age,
        bio: existing?.bio,
        telegramUsername: fromBot ? (typeof metadata?.kitto_username === 'string' ? metadata.kitto_username : undefined) : existing?.telegramUsername,
        role: existing?.role || 'user',
        provider: fromBot ? 'telegram' : 'google',
        createdAt: existing?.createdAt || new Date().toISOString(),
      };

      setUser(resolvedProfile);
      persistUserStorage(resolvedProfile);

      // Clean OAuth ?code= from browser URL bar
      if (typeof window !== 'undefined' && window.location.search.includes('code=')) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      // If user has no valid phone after Google OAuth, automatically prompt them!
      if (!fromBot && (!contactVal || !isValidUzbekPhone(contactVal))) {
        setIsPhonePromptOpen(true);
        setPhonePromptReason('Kitob almashish va eʼlon berish uchun telefon raqamingizni kiritish majburiy.');
      }

      // Async upsert to ensure cloud profile is up to date
      profilesService.upsertProfile(resolvedProfile).catch(() => {});
    } catch (e) {
      console.error('Error syncing Supabase user:', e);
    }
  }, []);

  const loadFromLocalStorage = useCallback(() => {
    try {
      const stored = localStorage.getItem(STORAGE_USER_KEY) || localStorage.getItem('bookswap_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === 'object' && parsed.id && parsed.name) {
          // If stored contact was mistakenly saved as email, clear it!
          if (parsed.contact && parsed.contact.includes('@')) {
            parsed.contact = '';
          }
          setUser(parsed);
          // Sync fresh profile from cloud
          profilesService.getProfile(parsed.id).then((fresh) => {
            if (fresh) {
              if (fresh.contact && fresh.contact.includes('@')) {
                fresh.contact = '';
              }
              setUser(fresh);
              persistUserStorage(fresh);
            }
          }).catch(() => {});
        }
      }
    } catch {
      // zero fake auto-login
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      if (checkInactivityExpiration()) clearUserStorage();
      else if (!launchData()) loadFromLocalStorage();
      setIsHydrated(true);
      return;
    }

    let mounted = true;
    const invalidateProfile = () => { revision.current++; };
    let deadline = 0;
    let timer: number | undefined;
    const checkDeadline = () => {
      window.clearTimeout(timer);
      if (!mounted || !deadline) return;
      const remaining = deadline - Date.now();
      if (remaining > 0) {
        timer = window.setTimeout(checkDeadline, remaining);
        return;
      }
      deadline = 0;
      revision.current++;
      setUser(null);
      clearUserStorage();
      // Never await auth calls while inside Supabase's auth listener.
      void supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    };
    document.addEventListener('visibilitychange', checkDeadline);
    window.addEventListener('pageshow', checkDeadline);
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const version = ++revision.current;
      if (session?.user) {
        // Token refresh and activity must not extend the original login.
        const signedIn = Date.parse(session.user.last_sign_in_at || '');
        deadline = Number.isFinite(signedIn)
          ? signedIn + FIFTEEN_DAYS_MS
          : deadline || Date.now() + FIFTEEN_DAYS_MS;
        checkDeadline();
        if (deadline) {
          setTimeout(() => {
            if (mounted && version === revision.current) void syncSupabaseUser(session.user);
          }, 0);
        }
      } else {
        deadline = 0;
        window.clearTimeout(timer);
        setUser(null);
        clearUserStorage();
      }
      setIsHydrated(true);
    });
    return () => {
      mounted = false;
      invalidateProfile();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', checkDeadline);
      window.removeEventListener('pageshow', checkDeadline);
      data.subscription.unsubscribe();
    };
  }, [syncSupabaseUser, loadFromLocalStorage]);

  const loginWithProfile = async (profile: {
    name: string;
    contact: string;
    email?: string;
    city?: string;
    avatar?: string;
    avatar_url?: string;
    role?: 'admin' | 'user';
    provider?: 'google' | 'telegram' | 'direct' | 'guest';
    telegramUsername?: string;
  }) => {
    const cleanName = profile.name.trim();
    const cleanContact = profile.contact.trim();
    const cleanEmail = profile.email ? profile.email.trim() : undefined;
    const cleanTg = profile.telegramUsername
      ? profile.telegramUsername.trim().replace(/^@/, '')
      : cleanContact.startsWith('@')
      ? cleanContact.replace(/^@/, '')
      : undefined;

    // Check if user profile already exists with this contact in Supabase
    let existingProfile: UserProfile | null = null;
    try {
      existingProfile = await profilesService.getProfileByContact(cleanContact);
    } catch {
      // ignore
    }

    const userId = existingProfile?.id || `usr_${Date.now()}`;
    const avatarUrl =
      profile.avatar ||
      profile.avatar_url ||
      existingProfile?.avatar ||
      `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanName)}&backgroundColor=141413,27272a,3f3f46`;

    const resolvedUser: UserProfile = {
      id: userId,
      name: cleanName || existingProfile?.name || 'Kitobxon',
      contact: cleanContact,
      email: cleanEmail || existingProfile?.email,
      city: profile.city?.trim() || existingProfile?.city || 'O‘zbekiston',
      favoriteGenres: existingProfile?.favoriteGenres || [],
      wishlistBooks: existingProfile?.wishlistBooks || [],
      avatar: avatarUrl,
      avatar_url: avatarUrl,
      role: existingProfile?.role || profile.role || 'user',
      provider: profile.provider || 'direct',
      telegramUsername: cleanTg || existingProfile?.telegramUsername,
      trustScore: existingProfile?.trustScore || 5,
      isTrusted: true,
      completedSwaps: existingProfile?.completedSwaps || 0,
      createdAt: existingProfile?.createdAt || new Date().toISOString(),
    };

    setUser(resolvedUser);
    persistUserStorage(resolvedUser);

    profilesService.upsertProfile(resolvedUser).catch((err) => {
      console.warn('Could not sync user profile to cloud:', err);
    });
    setIsAuthModalOpen(false);
    setAuthModalReason(null);
  };

  const updateProfile = useCallback((updates: Partial<UserProfile>, savedFor?: string) => {
    setUser((prev) => {
      if (!prev) return null;
      if (savedFor && savedFor !== prev.id) return prev;
      const avatarVal = updates.avatar || updates.avatar_url || prev.avatar;
      const updated: UserProfile = {
        ...prev,
        ...updates,
        avatar: avatarVal,
        avatar_url: avatarVal,
        name: updates.name ? updates.name.trim() : prev.name,
        provider: prev.provider,
        telegramUsername: prev.provider === 'telegram' ? prev.telegramUsername : updates.telegramUsername ?? prev.telegramUsername,
        contact: prev.provider === 'telegram' ? prev.contact : updates.contact ? updates.contact.trim() : prev.contact,
        city: updates.city ? updates.city.trim() : prev.city,
      };

      if (updates.name && !updates.avatar && !updates.avatar_url && !prev.avatar) {
        const generated = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(updated.name)}&backgroundColor=141413,27272a,3f3f46`;
        updated.avatar = generated;
        updated.avatar_url = generated;
      }

      if (!savedFor) profilesService.upsertProfile(updated).catch((err) => {
        console.warn('Could not update profile on cloud:', err);
      });

      persistUserStorage(updated);

      // Sync user's books in storage & cloud
      const syncBooks = (key: string) => {
        const raw = localStorage.getItem(key);
        if (raw) {
          try {
            const books = JSON.parse(raw);
            if (Array.isArray(books)) {
              let changed = false;
              const newBooks = books.map((b: Book) => {
                if (b.ownerId === updated.id) {
                  changed = true;
                  booksService.updateBook(b.id, {
                    ownerName: updated.name,
                    ownerContact: updated.contact,
                    ownerFavoriteGenres: updated.favoriteGenres,
                    ownerWishlist: updated.wishlistBooks,
                  }).catch(() => {});

                  return {
                    ...b,
                    ownerName: updated.name,
                    ownerContact: updated.contact,
                    ownerFavoriteGenres: updated.favoriteGenres,
                    ownerWishlist: updated.wishlistBooks,
                  };
                }
                return b;
              });
              if (changed) {
                localStorage.setItem(key, JSON.stringify(newBooks));
              }
            }
          } catch {
            // ignore
          }
        }
      };
      syncBooks('kitto_books');
      syncBooks('bookswap_books');

      return updated;
    });
  }, []);

  const loginWithTelegram = (customUsername?: string, customName?: string) => {
    let username = customUsername ? customUsername.replace(/^@/, '') : '';
    let name = customName || '';
    let photoUrl = '';

    if (typeof window !== 'undefined' && window.Telegram?.WebApp?.initDataUnsafe?.user) {
      const tg = window.Telegram.WebApp.initDataUnsafe.user;
      if (!username && tg.username) username = tg.username;
      if (!name) name = `${tg.first_name || ''} ${tg.last_name || ''}`.trim() || `@${username}`;
      if (tg.photo_url) photoUrl = tg.photo_url;
    }

    if (!name) name = username ? `@${username}` : 'Kitobxon';
    const contact = username ? `@${username}` : '';

    loginWithProfile({
      name,
      contact,
      telegramUsername: username || undefined,
      avatar: photoUrl || undefined,
      avatar_url: photoUrl || undefined,
      provider: 'telegram',
    });

    if (!contact || !isValidUzbekPhone(contact)) {
      setIsPhonePromptOpen(true);
      setPhonePromptReason('Kitob almashish va eʼlon berish uchun telefon raqamingizni kiriting.');
    }
  };

  const loginAsGuest = (name: string, contact?: string, email?: string) => {
    const cleanName = name.trim() || 'Mehmon kitobxon';
    const cleanContact = contact && isValidUzbekPhone(contact) ? formatUzbekPhone(contact) : '';

    loginWithProfile({
      name: cleanName,
      contact: cleanContact,
      email: email?.trim(),
      provider: 'guest',
    });
  };

  const logout = async () => {
    revision.current++;
    setUser(null);
    clearUserStorage();
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut({scope:'local'});
      } catch (e) {
        console.warn('Supabase signOut error:', e);
      }
    }
  };

  const openAuthModal = (reason?: string) => {
    setAuthModalReason(reason || null);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setAuthModalReason(null);
  };

  const hasValidPhone = Boolean(user && (isValidUzbekPhone(user.contact) ||
    (user.provider === 'telegram' && /^\+[1-9]\d{7,14}$/.test(user.contact))));

  const openPhonePrompt = useCallback((reason?: string) => {
    setPhonePromptReason(reason || null);
    setIsPhonePromptOpen(true);
  }, []);

  const closePhonePrompt = useCallback(() => {
    setIsPhonePromptOpen(false);
    setPhonePromptReason(null);
  }, []);

  const savePhoneNumber = useCallback(async (phone: string) => {
    const formatted = formatUzbekPhone(phone);
    if (!isValidUzbekPhone(formatted)) {
      throw new Error('Iltimos, toʻgʻri Oʻzbekiston telefon raqamini kiriting (+998...)');
    }
    updateProfile({ contact: formatted });
    setIsPhonePromptOpen(false);
    setPhonePromptReason(null);
  }, [updateProfile]);

  // Prompt for phone if user is authenticated but has no valid phone (e.g. from Google login)
  useEffect(() => {
    if (isHydrated && user && !hasValidPhone) {
      setIsPhonePromptOpen(true);
      setPhonePromptReason('Kitto platformasida kitob almashish va eʼlon berish uchun telefon raqam kiritish majburiy.');
    }
  }, [isHydrated, user, hasValidPhone]);

  const [adminAccount,setAdminAccount]=useState('');
  const accountId=user?.id;
  useEffect(()=>{
    if(!accountId || !isSupabaseConfigured)return;
    const abort=new AbortController();
    supabase.auth.getSession().then(async ({data:{session}})=>{
      if(session?.user.id!==accountId)return;
      const response=await fetch('/api/admin',{method:'HEAD',signal:abort.signal,
        headers:{Authorization:'Bearer '+session.access_token}});
      if(!abort.signal.aborted && response.status===204)setAdminAccount(accountId);
    }).catch(()=>{});
    return ()=>abort.abort();
  },[accountId]);
  const isAdmin = !!accountId && adminAccount===accountId;

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: isHydrated && !!user,
        isAdmin,
        loginWithProfile,
        updateProfile,
        loginWithTelegram,
        loginAsGuest,
        logout,
        isAuthModalOpen,
        authModalReason,
        openAuthModal,
        closeAuthModal,
        hasValidPhone,
        isPhonePromptOpen,
        phonePromptReason,
        openPhonePrompt,
        closePhonePrompt,
        savePhoneNumber,
      }}
    >
      <React.Fragment key={user?.id || 'anonymous'}>{children}</React.Fragment>
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
