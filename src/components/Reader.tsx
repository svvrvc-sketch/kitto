'use client';
import { History } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Book } from '@/types/book';
import { matches, norm } from '@/lib/reader';

type Item = { id: string; title: string; author: string };
type Entry = Item & { stage: string; year: number };
type Data = {
  items: Entry[];
  views: Item[];
  queries: string[];
  goals: Record<number, number>;
};
const empty: Data = { items: [], views: [], queries: [], goals: {} };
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
  useEffect(() => {
    change((d) => ({
      ...d,
      views: [
        { id, title, author },
        ...d.views.filter((x) => x.id !== id),
      ].slice(0, 12),
    }));
  }, [id, title, author, change]);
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
  const { data, change } = useReader();
  const { user } = useAuth();
  const pairs = matches(books, user);
  if (!pairs.length && !data.views.length) return null;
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
      {!!data.views.length && (
        <details>
          <summary><History size={19} aria-hidden /><span>Oxirgi ko‘rilganlar</span><small>{data.views.length}</small></summary>
          {data.views.map((x) => (
            <a key={x.id} href={'/book/' + encodeURIComponent(x.id)}>
              {x.title} · {x.author}
            </a>
          ))}
          <button onClick={() => change((d) => ({ ...d, views: [] }))}>
            Tarixni tozalash
          </button>
        </details>
      )}
    </div>
  );
}
