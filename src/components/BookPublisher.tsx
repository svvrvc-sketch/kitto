'use client';

import { supabase } from '@/lib/supabase';
import { exchangeDuration, durationText } from '@/lib/exchangeDuration';
import { BackLink } from "@/components/BackLink";
import {isCatalogCover} from '@/lib/catalog-cover';
import { KittoImage } from '@/components/KittoImage';
import { priced, priceLabel, listingType } from '@/lib/listings';
import { Terms } from '@/components/Sections';
import { Isbn, rememberIsbn } from '@/components/Isbn';
import React, { useState, useRef, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  Plus,
  BookOpen,
  Camera,
  CheckCircle2,
  Trash2,
  UploadCloud,
  ArrowLeftRight,
  MapPin,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Book, SwapType, DurationPreset, BookLocation, SwapTerm } from '@/types/book';
import { booksService } from '@/services/db';
import { uploadImageToStorage } from '@/utils/storage';
import { YandexMapPicker, Coordinates } from '@/components/YandexMapPicker';
import { LogoIcon } from '@/components/Logo';
import { BOOK_CATEGORIES } from '@/lib/book-constants';
import { UZBEKISTAN_REGIONS, regionFromLocation, specificLocation } from '@/lib/regions';
import { regionForCoordinates } from '@/lib/geo-utils';

const DURATION_PRESETS: { id: DurationPreset; label: string; text: string }[] = [
  { id: '1_week', label: '1 hafta', text: "1 haftaga o'qishga" },
  { id: '2_weeks', label: '2 hafta', text: "2 haftaga o'qishga" },
  { id: '1_month', label: '1 oy', text: "1 oyga o'qishga" },
];

function AddBookContent({ wanted: initialWanted }: { wanted: boolean }) {
  const [wanted, setWanted] = useState(initialWanted);
  const router = useRouter();
  const { user, openAuthModal, openPhonePrompt, hasValidPhone } = useAuth();
  const { showToast } = useToast();

  // Form Fields
  const [isbn,setIsbn]=useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState(wanted ? '' : 'Badiiy adabiyot');
  const [condition, setCondition] = useState<Book['condition']>(wanted ? '' : 'Yaxshi');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState('');

  // Swap options
  const [price,setPrice] = useState('');
  const [mode,setMode]=useState<'permanent'|'temporary'>('permanent');
  const [swapType, setSwapType] = useState<SwapType>(wanted ? 'sale' : 'permanent');
  React.useEffect(()=>{
    const params = new URLSearchParams(window.location.search);
    const initial=listingType(params.get('section'));
    if (params.has('wantedTitle')) {
      setTitle(params.get('wantedTitle')?.slice(0,120) || '');
      setAuthor(params.get('wantedAuthor')?.slice(0,90) || '');
    }
    if (initial) setSwapType(initial);
  },[]);
  const [durationPreset, setDurationPreset] = useState<DurationPreset>('2_weeks');
  const [returnConditionNote, setReturnConditionNote] = useState('');

  // Geolocation
  const [addressText, setAddressText] = useState('');
  const [region, setRegion] = useState(wanted ? '' : regionFromLocation(user?.city));
  const [coordinatesConfirmed, setCoordinatesConfirmed] = useState(false);
  const [coordinates, setCoordinates] = useState<Coordinates>({
    lat: 41.311081,
    lng: 69.240562,
  });

  // Upload state
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Faqat rasm formatidagi fayllar qabul qilinadi', 'error');
      return;
    }

    setIsUploading(true);
    try {
      const url = await uploadImageToStorage(file, 'covers');
      setCoverUrl(url);
      showToast('Rasm muvaffaqiyatli yuklandi', 'success');
    } catch {
      showToast('Rasm yuklashda xatolik yuz berdi', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      openAuthModal('E’lon joylash uchun tizimga kiring');
      return;
    }

    if (wanted) {
      if (!title.trim()) return showToast('Kitob nomini kiriting', 'error');
      if (coverUrl && !coverUrl.startsWith('https://')) {
        return showToast('Muqova yuklanmadi. Qayta yuklang yoki rasmsiz davom eting.', 'error');
      }
      setIsSubmitting(true);
      try {
        const {error} = await supabase.from('wanted_books').insert({
          title: title.trim(), author: author.trim(), genre: category || null,
          condition: condition || null, note: description.trim() || null,
          cover_url: coverUrl || null, region: region || null, kind: swapType,
          budget: priced(swapType) && price ? Number(price) : null,
          period: swapType === 'temporary' || (swapType === 'permanent' && mode === 'temporary')
            ? exchangeDuration(durationPreset) : null,
        });
        if (error?.code === '23505') return showToast('Bu kitob uchun e’lon bergansiz.', 'info');
        if (error) throw error;
        showToast('E’lon “Izlanayotgan kitoblar” bo‘limiga joylandi');
        router.replace('/wanted');
      } catch {
        showToast('E’lon saqlanmadi. Qayta urinib ko‘ring.', 'error');
      } finally { setIsSubmitting(false); }
      return;
    }

    if (!user.contact || user.contact.includes('@') || !hasValidPhone) {
      openPhonePrompt('Kitob eʼlonini joylashtirish uchun telefon raqamingizni kiritish majburiy!');
      return;
    }

    if (priced(swapType) && !/^[1-9][0-9]{0,11}$/.test(price)) {
      showToast('Narxni so‘mda musbat butun son bilan kiriting', 'error');
      return;
    }
    if (!coverUrl) {
      showToast('Kitob rasmini yuklang yoki ISBN orqali muqovani toping', 'error');
      return;
    }

    if (!title.trim() || !author.trim()) {
      showToast('Kitob nomi va muallifini kiriting', 'error');
      return;
    }

    if (!region) {
      showToast('Kitob joylashgan hududni tanlang', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      let durationLabel = 'Doimiy almashuv';
      if (swapType === 'gift') {
        durationLabel = "Bepul sovg'a";
      } else if (swapType === 'temporary') {
        const p = DURATION_PRESETS.find((x) => x.id === durationPreset);
        durationLabel = p ? p.text : "2 haftaga o'qishga";
      }

      const swapTerm: SwapTerm = {
        type: swapType,
      exchangeMode: swapType==='permanent'?mode:undefined,
        priceUZS: priced(swapType) ? Number(price) : undefined,
        durationPreset: swapType==='permanent' && mode==='temporary' ? exchangeDuration(durationPreset) : swapType === 'temporary' ? durationPreset : undefined,
        durationLabel: swapType==='permanent' && mode==='temporary' ? 'Vaqtinchalik · ' + durationText(durationPreset) : priceLabel(swapType, Number(price)) || durationLabel,
        returnConditionNote: swapType === 'temporary' ? returnConditionNote.trim() || undefined : undefined,
      };

      const location: BookLocation = {
        lat: coordinates.lat,
        lng: coordinates.lng,
        addressText: specificLocation(addressText) || region,
        coordinatesConfirmed,
      };

      const newBook: Book = {
        id: `book-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        title: title.trim(),
        author: author.trim(),
        category,
        condition,
        description: description.trim() || undefined,
        coverUrl,
        ownerId: user.id,
        ownerName: user.name || 'Kitobxon',
        ownerContact: user.contact,
        city: region,
        location,
        swapTerm,
        status: 'active',
        ownerFavoriteGenres: user.favoriteGenres || [],
        ownerWishlist: user.wishlistBooks || [],
        createdAt: new Date().toISOString(),
        type: swapType === 'gift' ? 'gift' : 'swap',
        exactLocation: location.addressText,
        coordinates: { lat: location.lat, lng: location.lng },
        isCompleted: false,
      };

      await booksService.addBook(newBook);
      rememberIsbn(user.id,isbn,newBook.title,newBook.author,coverUrl);
      showToast('Kitob muvaffaqiyatli joylashtirildi!', 'success');
      router.push(swapType==='sale' && new URLSearchParams(window.location.search).get('from')==='seller'?'/seller':'/cabinet?tab=my_books');
    } catch (err) {
      console.error('Book add error:', err);
      showToast('Kitob joylashda xatolik yuz berdi', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F2E9] dark:bg-stone-950 text-stone-900 dark:text-stone-100 flex flex-col">
      {/* Clean Store Header */}
      <header className="sticky top-0 z-30 w-full bg-[#F6F2E9]/90 dark:bg-stone-900/90 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="p-1.5 rounded-xl bg-teal-600 text-white shadow-xs">
                <LogoIcon size={20} />
              </div>
              <span className="font-sans text-lg font-bold">Kitto</span>
            </Link>
            <span className="text-stone-300 dark:text-stone-700">/</span>
            <BackLink fallback={wanted ? "/wanted" : "/catalog"} />
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/cabinet"
              className="px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-xs font-semibold"
            >
              Kabinetim
            </Link>
          </div>
        </div>
      </header>

      <div className="flex flex-col flex-1 min-h-screen">
        {/* Content Body */}
        <main className="guide publisher flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
          {/* Header */}
          <div className="mb-4">
            <h1 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight">
              E’lon joylash
            </h1>
            <div className="exchange-choice">
              <div role="group" aria-label="E’lon maqsadi">
                {([false, true] as const).map(seeking => {
                  const Icon = seeking ? Search : BookOpen;
                  return (
                    <button key={String(seeking)} type="button" aria-pressed={wanted === seeking}
                      className="flex items-center justify-center gap-1.5 font-semibold"
                      disabled={isSubmitting}
                      onClick={() => {
                        if (wanted === seeking) return;
                        setWanted(seeking);
                        setSwapType(seeking ? 'sale' : 'permanent');
                        setPrice('');
                        if (!seeking) {
                          if (!category) setCategory('Badiiy adabiyot');
                          if (!condition) setCondition('Yaxshi');
                        }
                      }}>
                      <Icon size={17} aria-hidden="true" />
                      {seeking ? 'Kitob izlayapman' : 'Kitobim bor'}
                    </button>
                  );
                })}
              </div>
              <p role="status">{wanted ? 'So‘rovingiz “Izlanayotgan kitoblar” bo‘limida ko‘rinadi.' : 'Kitobingiz katalogda ko‘rinadi.'}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Swap Terms Section */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 shadow-editorial space-y-5">
              <h2 className="font-sans text-base font-bold flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>E’lon turi *</span>
              </h2>

              <Terms wanted={wanted} duration={exchangeDuration(durationPreset)} setDuration={setDurationPreset} mode={mode} setMode={setMode} type={swapType} select={setSwapType} price={price} setPrice={setPrice} />
              {/* Temporary duration presets */}
              {swapType === 'temporary' && (
                <div className="p-4 rounded-2xl bg-teal-50/60 dark:bg-teal-950/20 border border-teal-200/80 dark:border-teal-900/50 space-y-3 animate-in fade-in duration-150">
                  <label className="block text-xs font-semibold text-teal-950 dark:text-teal-200">
                    Mutolaa muddati:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {DURATION_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={durationPreset === preset.id} onClick={() => setDurationPreset(preset.id)}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                          durationPreset === preset.id
                            ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                            : 'bg-white dark:bg-zinc-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-zinc-700'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {!wanted && <div>
                    <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                      Qaytarish sharti (ixtiyoriy)
                    </label>
                    <input
                      type="text"
                      value={returnConditionNote}
                      onChange={(e) => setReturnConditionNote(e.target.value)}
                      placeholder="Masalan: Varaqlarini bukmay, toza holda qaytarish sharti bilan"
                      className="w-full px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-stone-900 dark:text-stone-100"
                    />
                  </div>}
                </div>
              )}
            </div>

            {/* 1. Real Photo Section */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 shadow-editorial space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-sans text-base font-bold flex items-center gap-2">
                    <Camera className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span>Kitob muqovasi {wanted ? "(ixtiyoriy)" : "*"}</span>
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Rasm yuklang yoki quyida ISBN orqali muqovani toping.
                  </p>
                </div>
                {coverUrl && (
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isCatalogCover(coverUrl)?"Katalog muqovasi":"Yuklandi"}</span>
                  </span>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />

              {!coverUrl ? (
                <div
                  role="button" tabIndex={isUploading ? -1 : 0} aria-disabled={isUploading}
                  onKeyDown={event => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      event.currentTarget.click();
                    }
                  }}
                  onClick={() => !isUploading && fileInputRef.current?.click()}
                  className="border-2 border-dashed border-stone-300 dark:border-zinc-700 hover:border-stone-900 dark:hover:border-stone-100 rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 bg-stone-50/50 dark:bg-zinc-850/50 group"
                >
                  <div className="p-4 rounded-2xl bg-white dark:bg-zinc-800 text-stone-700 dark:text-stone-200 shadow-sm group-hover:scale-105 transition-transform">
                    {isUploading ? (
                      <div className="w-8 h-8 border-2 border-stone-400 border-t-stone-900 rounded-full animate-spin" />
                    ) : (
                      <UploadCloud className="w-8 h-8 stroke-[1.8]" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-stone-900 dark:text-stone-100">
                      {isUploading ? 'Rasm optimallashtirilmoqda...' : 'Rasm yuklash uchun bosing'}
                    </div>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1">
                      Kameradan yoki galereyadan JPG, PNG yoki WEBP rasm tanlang.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="relative w-44 sm:w-52 aspect-[3/4] rounded-2xl overflow-hidden border-2 border-stone-200 dark:border-zinc-700 shadow-book group mx-auto sm:mx-0">
                  <KittoImage sizes="(max-width: 639px) 46vw, (max-width: 1080px) 30vw, 270px" src={coverUrl} alt="Tanlangan kitob" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setCoverUrl('');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="absolute top-2 right-2 p-2 rounded-xl bg-black/70 hover:bg-black text-white backdrop-blur-xs transition-colors shadow-sm"
                    title="O'chirish"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* 2. Book Info Section */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 shadow-editorial space-y-5">
              <h2 className="font-sans text-base font-bold flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>Kitob maʼlumotlari</span>
              </h2>

              <Isbn coverUrl={coverUrl} setCoverUrl={setCoverUrl} uid={user?.id} value={isbn} set={setIsbn} fill={(name,writer)=>{setTitle(name);if(writer)setAuthor(writer)}} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1.5">
                    Kitob nomi *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={wanted ? 120 : undefined} aria-label="Kitob nomi"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Masalan: Ufq yoki Atom odatlari"
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1.5">
                    Muallif {wanted ? "(ixtiyoriy)" : "*"}
                  </label>
                  <input
                    type="text"
                    required={!wanted} maxLength={wanted ? 90 : undefined} aria-label="Muallif"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Masalan: Said Ahmad yoki Jeyms Klir"
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1.5">
                    Janr / Kategoriya {wanted ? "" : "*"}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-900"
                  >
                    {wanted && <option value="">Ixtiyoriy</option>}
                    {BOOK_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1.5">
                    Kitob holati {wanted ? "" : "*"}
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['Yangi', "A'lo", 'Yaxshi', "O'rtacha"] as const).map((cond) => (
                      <button
                        key={cond}
                        type="button"
                        aria-pressed={condition === cond} onClick={() => setCondition(wanted && condition===cond ? "" : cond)}
                        className={`py-2 px-2 text-center rounded-xl text-xs font-semibold border transition-all ${
                          condition === cond
                            ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                            : 'bg-stone-50 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
                        }`}
                      >
                        {cond}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1.5">
                  Izoh (ixtiyoriy)
                </label>
                <textarea
                  rows={3}
                  maxLength={wanted ? 500 : undefined} aria-label="Izoh"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={wanted ? "Qaysi nashr, til yoki tarjima kerak?" : "Kitob haqida taassurotlaringiz, tili yoki tarjimasi haqida maʼlumot..."}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-900"
                />
              </div>
            </div>

            {/* 4. Location Section */}
            <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 space-y-3">
              <h2 className="font-sans text-base font-bold flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>{wanted ? 'Hudud' : 'Uchrashuv joyi'}</span>
              </h2>
              <div className={wanted ? "grid gap-3" : "grid sm:grid-cols-2 gap-3"}>
              <label className="block space-y-1.5"><span className="text-xs text-stone-700 dark:text-stone-300">Hudud</span>
                <select id="book-region" required={!wanted} value={region} onChange={e=>{setRegion(e.target.value);setCoordinatesConfirmed(false);setAddressText('');}} className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm">
                  <option value="">{wanted ? 'Barcha hududlar' : 'Hududni tanlang'}</option>
                  {UZBEKISTAN_REGIONS.map(r=><option key={r.id} value={r.name}>{r.name}</option>)}
                </select>
              </label>
              {!wanted && <div>
                <label htmlFor="book-landmark" className="block text-xs font-semibold text-stone-900 dark:text-stone-100 mb-1.5">
                  Mo‘ljal (ixtiyoriy)
                </label>
                <input
                  id="book-landmark" type="text"
                  value={addressText}
                  onChange={(e) => setAddressText(e.target.value)}
                  placeholder="Masalan, kutubxona oldida"
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-teal-600 dark:focus:ring-teal-500"
                />
              </div>}

              </div>
              {wanted ? <p className="text-sm text-stone-500">Kitob nomi va kiritilgan muallif mos kelsa, Telegram orqali xabar beramiz.</p> : <div className="w-full">
                <YandexMapPicker
                  regionView={coordinatesConfirmed ? undefined : region}
              initialCoordinates={coordinates}
                  onCoordinatesChange={(coords) => {setCoordinates(coords);const detected=regionForCoordinates(coords.lat,coords.lng);setCoordinatesConfirmed(Boolean(detected));if(detected)setRegion(detected);setAddressText('');}}
                  onAddressChange={(addr) => {const detected = regionFromLocation(addr); if (detected) setRegion(detected); if (specificLocation(addr)) setAddressText(addr);}}
                  addressText={addressText}
                  height="240px"
                />
              </div>}
            </div>

            {/* Submit Button */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Link
                href={wanted ? "/wanted" : "/catalog"}
                className="px-5 py-3 rounded-2xl border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-stone-300 font-semibold text-xs hover:bg-stone-50"
              >
                Bekor qilish
              </Link>

              <button
                type="submit"
                disabled={isSubmitting || isUploading}
                className="px-8 py-3.5 rounded-2xl bg-teal-600 hover:bg-teal-700 active:scale-[0.98] text-white font-semibold text-xs tracking-wide shadow-md transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmitting ? (
                  <span>Joylashtirilmoqda...</span>
                ) : (
                  <>
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>{wanted ? 'E’lon berish' : 'Kitobni eʼlon qilish'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}

export default function BookPublisher({ wanted = false }: { wanted?: boolean }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F2E9] dark:bg-zinc-950 flex items-center justify-center">
          <div className="animate-pulse font-sans text-lg text-stone-600">Yuklanmoqda...</div>
        </div>
      }
    >
      <AddBookContent wanted={wanted} />
    </Suspense>
  );
}
