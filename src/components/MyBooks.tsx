'use client';
import {useState,useMemo} from 'react';
import {useRouter,useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {BookCopy,BookOpen,Search,X,Trash2} from 'lucide-react';
import {KittoImage} from './KittoImage';
import {listingNames} from '@/lib/listings';
import {Book} from '@/types/book';

export function MyBooks({myBooks, loading, onDelete}: {
  myBooks: Book[];
  loading: boolean;
  onDelete: (id:string) => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeCount = myBooks.filter(b => b.status === 'active' || String(b.status) === 'available').length;
  const swappedCount = myBooks.filter(b => b.status === 'swapped' || b.isCompleted).length;
  // My Books Search & Filter State
  const [myBooksSearchQuery, setMyBooksSearchQuery] = useState('');
  const filter = searchParams.get('filter');
  const myBooksFilterStatus = filter === 'active' || filter === 'swapped' || filter === 'temporarily_given' ? filter : 'all';
  const setMyBooksFilterStatus = (status: 'all' | 'active' | 'swapped') => {
    const params = new URLSearchParams(searchParams.toString());
    if (status === 'all') params.delete('filter');
    else params.set('filter', status);
    router.replace(`/wishlist?${params}`, {scroll: false});
  };

  // Filtered My Books
  const filteredMyBooks = useMemo(() => {
    let list = myBooks;
    if (myBooksFilterStatus === 'active') {
      list = list.filter((b) => b.status === 'active' || (b.status as string) === 'available');
    } else if (myBooksFilterStatus === 'swapped') {
      list = list.filter((b) => b.status === 'swapped' || Boolean(b.isCompleted));
    } else if (myBooksFilterStatus === 'temporarily_given') {
      list = list.filter((b) => b.status === 'temporarily_given');
    }
    if (myBooksSearchQuery.trim()) {
      const q = myBooksSearchQuery.toLowerCase().trim();
      list = list.filter(
        (b) =>
          (b.title && b.title.toLowerCase().includes(q)) ||
          (b.author && b.author.toLowerCase().includes(q))
      );
    }
    return list;
  }, [myBooks, myBooksFilterStatus, myBooksSearchQuery]);

  return (
    <div id="bookshelf" data-empty={myBooks.length === 0} className={`space-y-4 animate-in fade-in duration-200 ${myBooks.length ? "library" : ""}`}>
      {/* Search & Filter Bar */}
      {myBooks.length > 0 && (
      <div className="library-tools flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-stone-400" />
          <input
            type="text"
            value={myBooksSearchQuery}
            onChange={(e) => setMyBooksSearchQuery(e.target.value)}
            placeholder="E’lonlardan qidirish…"
            className="w-full pl-8 pr-7 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-teal-500"
          />
          {myBooksSearchQuery && (
            <button
              onClick={() => setMyBooksSearchQuery('')}
              className="absolute right-2.5 top-2.5 text-stone-400 hover:text-stone-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <button
            aria-pressed={myBooksFilterStatus === 'all'}
            onClick={() => setMyBooksFilterStatus('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              myBooksFilterStatus === 'all'
                ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 shadow-2xs'
                : 'bg-stone-100 dark:bg-zinc-800 text-stone-600 dark:text-stone-300'
            }`}
          >
            Barchasi ({myBooks.length})
          </button>
          <button
            aria-pressed={myBooksFilterStatus === 'active'}
            onClick={() => setMyBooksFilterStatus('active')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              myBooksFilterStatus === 'active'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'bg-stone-100 dark:bg-zinc-800 text-stone-600 dark:text-stone-300'
            }`}
          >
            Faol ({activeCount})
          </button>
          <button
            aria-pressed={myBooksFilterStatus === 'swapped'}
            onClick={() => setMyBooksFilterStatus('swapped')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              myBooksFilterStatus === 'swapped'
                ? 'bg-teal-600 text-white shadow-2xs'
                : 'bg-stone-100 dark:bg-zinc-800 text-stone-600 dark:text-stone-300'
            }`}
          >
            Yakunlangan ({swappedCount})
          </button>
        </div>
      </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-[3/4] rounded-2xl bg-stone-200 dark:bg-zinc-800" />
          ))}
        </div>
      ) : filteredMyBooks.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredMyBooks.map((book) => (
            <div
              key={book.id}
              className="min-w-0 flex flex-col justify-between group"
            >
              <div>
                {/* Book Cover */}
                <Link href={`/book/${book.id}`} className="block relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-stone-100 dark:bg-zinc-800 mb-2.5">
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
                    {listingNames[book.swapTerm?.type || 'permanent']}
                  </div>
                </Link>

                <Link href={`/book/${book.id}`} className="block">
                  <h3 className="font-sans text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100 truncate group-hover:text-teal-700 dark:group-hover:text-teal-400">
                    {book.title}
                  </h3>
                  <p className="text-[11px] text-stone-500 dark:text-zinc-400 truncate mt-0.5">
                    {book.author}
                  </p>
                </Link>
              </div>

              {/* Controls */}
              <div className="mt-3 pt-2.5 border-t border-[var(--line)] flex items-center justify-between gap-2">
                <span className="text-[10px] font-medium text-stone-500 dark:text-zinc-400">
                  {book.status === 'active' || (book.status as string) === 'available' ? 'Faol e\'lon' : book.status === 'temporarily_given' ? 'Vaqtinchalik berilgan' : book.status==='in_exchange'?'Band qilindi':book.swapTerm?.type==='sale'?'Sotilgan':book.swapTerm?.type==='gift'?'Hadya qilingan':'Almashilgan'}
                </span>

                <button
                  onClick={() => { if (confirm('Kitobni o‘chirmoqchimisiz?')) onDelete(book.id); }}
                  className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 text-stone-400 hover:text-red-600 transition-colors"
                  title="O'chirish"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="books-empty py-8 px-3 text-center">
          <BookCopy className="mx-auto mb-3 text-[var(--accent)]" size={28} strokeWidth={1.7} aria-hidden />
          <h2 className="font-semibold">
            {!myBooksSearchQuery && myBooksFilterStatus === 'active' ? 'Faol kitoblaringiz yo‘q' : myBooksSearchQuery || myBooksFilterStatus !== 'all' ? 'Mos kitob topilmadi' : 'Hali kitob joylamagansiz'}
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {!myBooksSearchQuery && myBooksFilterStatus === 'active'
              ? 'Faol e’lonlaringiz shu yerda ko‘rinadi.'
              : myBooksSearchQuery || myBooksFilterStatus !== 'all'
              ? 'Boshqa kalit so‘z bilan qidiring yoki filtrlarni tozalang.'
              : 'Kitob qo‘shish uchun «Joylash»ni bosing.'}
          </p>
          {myBooksSearchQuery || myBooksFilterStatus !== 'all' ? (
            <button
              type="button"
              onClick={() => {
                setMyBooksSearchQuery('');
                setMyBooksFilterStatus('all');
              }}
              className="mt-4 inline-flex items-center gap-2 py-2 px-4 rounded-xl bg-stone-200 dark:bg-zinc-800 text-stone-800 dark:text-stone-200 font-semibold text-xs"
            >
              Filtrni tozalash
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
