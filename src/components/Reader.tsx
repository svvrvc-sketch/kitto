'use client';
import { BookOpen, ChevronRight } from 'lucide-react';
import { KittoImage } from './KittoImage';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Book } from '@/types/book';
import { matches, norm } from '@/lib/reader';

type Item = { id: string; title: string; author: string };
type Entry = Item & { stage: string; year: number };
type Data = {
  items: Entry[];
  queries: string[];
  goals: Record<number, number>;
};
const empty: Data = { items: [], queries: [], goals: {} };
const stages = ['O‘qimoqchiman', 'O‘qiyapman', 'O‘qib bo‘ldim'];
function read(key: string): Data {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') || empty;
  } catch {
    return empty;
  }
}
export function useReader() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const key = 'kitto:library:' + (user?.id || 'guest');
  const [current, set] = useState({ key: '', data: empty });
  useEffect(() => {
    const load = () => set({ key, data: read(key) });
    load();
    window.addEventListener('storage', load);
    window.addEventListener('reader-change', load);
    return () => {
      window.removeEventListener('storage', load);
      window.removeEventListener('reader-change', load);
    };
  }, [key]);
  const change = useCallback(
    (update: (d: Data) => Data) => {
      try {
        localStorage.setItem(key, JSON.stringify(update(read(key))));
        window.dispatchEvent(new Event('reader-change'));
      } catch {
        showToast('Brauzerda saqlab bo‘lmadi', 'error');
      }
    },
    [key, showToast],
  );
  const search = (s: string) => {
    const q = s.trim().slice(0, 100);
    if (q)
      change((d) => ({
        ...d,
        queries: [q, ...d.queries.filter((x) => norm(x) !== norm(q))].slice(
          0,
          8,
        ),
      }));
  };
  return { data: current.key === key ? current.data : empty, change, search };
}
function stageChange(d: Data, item: Item, stage: string): Data {
  const rest = d.items.filter((x) => x.id !== item.id);
  return {
    ...d,
    items: stage
      ? [{ ...item, stage, year: new Date().getFullYear() }, ...rest]
      : rest,
  };
}
export function ReadingStatus({ book }: { book: Book }) {
  const { data, change } = useReader();
  const { id, title, author } = book;
  return (
    <label className="reader-line">
      Mutolaa
      <select
        value={data.items.find((x) => x.id === id)?.stage || ''}
        onChange={(e) =>
          change((d) => stageChange(d, { id, title, author }, e.target.value))
        }
      >
        <option value="">Tanlanmagan</option>
        {stages.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </label>
  );
}
export function Library({ books }: { books: Book[] }) {
  const { user } = useAuth();
  const pairs = matches(books, user);
  if (!pairs.length) return null;
  return (
    <div className="reader reading-tools">
      {pairs.length > 0 && (
        <details open>
          <summary>O‘zaro mos kitoblar ({pairs.length})</summary>
          {pairs.map(({ book, offer }) => (
            <a
              key={book.id}
              href={'/catalog?book=' + encodeURIComponent(book.id)}
            >
              {book.title} uchun «{offer.title}»ni taklif qiling
            </a>
          ))}
        </details>
      )}
    </div>
  );
}

export function ReadingList({ items, books, change, open }: {
  items: Entry[];
  books: Book[];
  change: ReturnType<typeof useReader>['change'];
  open: (book: Book) => void;
}) {
  const [filter, setFilter] = useState('');
  const byId = new Map(books.map(book => [book.id, book]));
  const visible = filter ? items.filter(item => item.stage === filter) : items;

  return (
    <section aria-label="Mutolaa">
      <div className="reading-filters" role="group" aria-label="O‘qish holati">
        {stages.map(stage => (
          <button type="button" key={stage} aria-pressed={filter === stage}
            onClick={() => setFilter(filter === stage ? '' : stage)}>
            <strong>{items.filter(item => item.stage === stage).length}</strong>
            {stage}
          </button>
        ))}
      </div>
      {!visible.length && (
        <div className="py-12 px-3 text-center">
          <BookOpen className="mx-auto mb-3 text-[var(--accent)]" size={30} aria-hidden />
          <h2 className="font-semibold">{filter ? 'Bu holatda kitob yo‘q' : 'Mutolaa ro‘yxati bo‘sh'}</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">Kitob sahifasida «Mutolaa» holatini tanlang.</p>
        </div>
      )}
      {visible.map(item => {
        const book = byId.get(item.id);
        return (
          <article key={item.id} className="reading-entry">
            <button type="button" disabled={!book} onClick={() => book && open(book)}>
              {book?.coverUrl
                ? <KittoImage src={book.coverUrl} width={48} height={66} alt="" className="rounded-lg object-cover w-12 h-[66px] shrink-0" />
                : <BookOpen size={24} className="mx-3 shrink-0" aria-hidden />}
              <span className="min-w-0 flex-1">
                <strong className="block">{item.title}</strong>
                <span className="text-sm text-[var(--muted)]">{item.author}</span>
              </span>
              {book && <ChevronRight size={17} aria-hidden />}
            </button>
            <select aria-label={item.title + ' — o‘qish holati'} value={item.stage}
              onChange={event => {
                const stage = event.target.value;
                change(data => stageChange(data, item, stage));
              }}>
              {stages.map(stage => <option key={stage}>{stage}</option>)}
              <option value="">Ro‘yxatdan olib tashlash</option>
            </select>
          </article>
        );
      })}
    </section>
  );
}
