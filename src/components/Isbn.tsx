"use client";
import { useRef, useState, useEffect } from "react";
import { isbnCode, canonicalIsbn } from "@/lib/reader";
import { Search } from "lucide-react";

function key(uid: string, code: string) {
  return "kitto:isbn:" + uid + ":" + canonicalIsbn(code);
}

export function rememberIsbn(
  uid: string,
  value: string,
  title: string,
  author: string,
) {
  if (!isbnCode(value) || !title || !author) return;
  try {
    localStorage.setItem(key(uid, value), JSON.stringify({ title, author }));
  } catch {
    /* Publishing works even if local storage is unavailable. */
  }
}

export function Isbn({
  value,
  set,
  fill,
  uid,
}: {
  value: string;
  set: (s: string) => void;
  uid?: string;
  fill: (title: string, author: string) => void;
}) {
  const [notice, tell] = useState("");
  const [busy, wait] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function lookup() {
    if (busy) return;
    const code = isbnCode(value);
    if (!code) return tell("ISBN-10 yoki ISBN-13 raqamini tekshiring.");
    if (uid) {
      try {
        const saved = JSON.parse(
          localStorage.getItem(key(uid, code)) || "null",
        );
        if (
          typeof saved?.title === "string" &&
          typeof saved.author === "string"
        ) {
          fill(saved.title, saved.author);
          return tell("Shu qurilmadagi avvalgi e’loningizdan olindi.");
        }
      } catch {
        /* Continue with the public catalogs. */
      }
    }
    wait(true);
    tell("");
    const task = new AbortController();
    controller.current = task;
    const timer = setTimeout(() => task.abort(), 11000);
    try {
      const res = await fetch("/api/isbn?code=" + code, {
        signal: task.signal,
      });
      if (res.status === 404)
        return tell(
          "Bu ISBN kataloglarda yo‘q. Nom va muallifni quyida kiriting.",
        );
      const book = await res.json();
      if (res.status === 503 && book.missing?.length === 1) {
        return tell(
          book.missing[0] +
            " katalogida yozuv yo‘q. Ikkinchi manba vaqtincha ishlamayapti. Nom va muallifni quyida kiriting.",
        );
      }
      if (!res.ok) throw new Error();
      if (!book.title) throw new Error();
      fill(book.title, book.author || "");
      tell(
        book.source +
          (book.author
            ? " orqali to‘ldirildi. Ma’lumotlarni tekshiring."
            : " orqali nomi topildi. Muallifni kiriting."),
      );
    } catch {
      tell(
        "Qidiruvni yakunlab bo‘lmadi. Qayta urining yoki nom va muallifni quyida kiriting.",
      );
    } finally {
      clearTimeout(timer);
      wait(false);
    }
  }
  return (
    <details className="reader isbn-lookup">
      <summary>ISBN orqali to‘ldirish</summary>
      <div>
        <input
          aria-label="ISBN"
          placeholder="ISBN-10 yoki ISBN-13"
          maxLength={32}
          disabled={busy}
          value={value}
          onChange={(e) => {
            set(e.target.value);
            tell("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void lookup();
            }
          }}
        />
        <button type="button" disabled={busy || !value.trim()} onClick={lookup}>
          <Search size={16} />
          {busy ? "Izlash…" : "Topish"}
        </button>
      </div>
      <p role="status">{notice}</p>
    </details>
  );
}
