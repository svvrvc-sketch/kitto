'use client';
import { useState } from 'react';
import { isbnCode } from '@/lib/reader';
export function Isbn({
  fill,
}: {
  fill: (name: string, author: string) => void;
}) {
  const [value, set] = useState(''),
    [notice, tell] = useState(''),
    [busy, wait] = useState(false);
  async function lookup() {
    const isbn = isbnCode(value);
    if (!isbn) return tell('ISBN-10 yoki ISBN-13 raqamini tekshiring.');
    wait(true);
    tell('');
    try {
      const res = await fetch(
        'https://openlibrary.org/api/books?format=json&jscmd=data&bibkeys=ISBN:' +
          isbn,
        { signal: AbortSignal.timeout(9000) },
      );
      if (!res.ok) throw Error();
      const book = (await res.json())['ISBN:' + isbn];
      if (!book?.title)
        return tell('Kitob topilmadi. Ma’lumotni qo‘lda kiriting.');
      fill(
        book.title,
        book.authors?.map((a: { name: string }) => a.name).join(', ') || '',
      );
      tell('Open Library ma’lumotlarini tekshiring.');
    } catch {
      tell('Open Library bilan aloqa yo‘q. Qo‘lda kiritishingiz mumkin.');
    } finally {
      wait(false);
    }
  }
  return (
    <details className="reader">
      <summary>ISBN orqali to‘ldirish</summary>
      <div className="reader-line">
        <input
          aria-label="ISBN"
          placeholder="ISBN-10 yoki ISBN-13"
          maxLength={23}
          disabled={busy}
          value={value}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void lookup();
            }
          }}
        />
        <button type="button" disabled={busy} onClick={lookup}>
          {busy ? 'Izlanmoqda…' : 'Topish'}
        </button>
      </div>
      <p role="status">{notice}</p>
    </details>
  );
}
