"use client";
import { useRef, useState, useEffect } from "react";
import { isbnCode, canonicalIsbn } from "@/lib/reader";
import { isCatalogCover } from "@/lib/catalog-cover";
import type { Dispatch, SetStateAction } from "react";
import { Search } from "lucide-react";

function key(uid: string, code: string) {
  return "kitto:isbn:" + uid + ":" + canonicalIsbn(code);
}

export function rememberIsbn(
  uid: string,
  value: string,
  title: string,
  author: string,
  coverUrl: string,
) {
  if (!isbnCode(value) || !title || !author) return;
  try {
    localStorage.setItem(
      key(uid, value),
      JSON.stringify({
        title,
        author,
        coverUrl: isCatalogCover(coverUrl) ? coverUrl : undefined,
      }),
    );
  } catch {
    /* Publishing works even if local storage is unavailable. */
  }
}

export function Isbn({
  value,
  set,
  fill,
  uid,
  coverUrl,
  setCoverUrl,
}: {
  coverUrl: string;
  setCoverUrl: Dispatch<SetStateAction<string>>;
  value: string;
  set: (s: string) => void;
  uid?: string;
  fill: (title: string, author: string) => void;
}) {
  const [notice, tell] = useState("");
  const [busy, wait] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function loadCover(
    url: string | undefined,
    code: string,
    signal: AbortSignal,
  ) {
    if (coverUrl && !isCatalogCover(coverUrl)) return;
    const src = isCatalogCover(url)
      ? url!
      : "https://covers.openlibrary.org/b/isbn/" +
        canonicalIsbn(code) +
        "-L.jpg?default=false";
    const ok = await new Promise<boolean>((resolve) => {
      const image = new Image();
      const finish = (ok: boolean) => {
        clearTimeout(timer);
        image.onload = null;
        image.onerror = null;
        resolve(ok);
      };
      const timer = setTimeout(() => finish(false), 5000);
      image.onload = () =>
        finish(image.naturalWidth > 10 && image.naturalHeight > 10);
      image.onerror = () => finish(false);
      image.src = src;
    });
    if (signal.aborted) return;
    if (ok) setCoverUrl((old) => (old && !isCatalogCover(old) ? old : src));
    else tell((text) => text + " Muqova topilmadi.");
  }
  async function lookup() {
    if (busy) return;
    const code = isbnCode(value);
    if (!code) return tell("ISBN-10 yoki ISBN-13 raqamini tekshiring.");
    wait(true);
    const task = new AbortController();
    controller.current = task;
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
          tell("Shu qurilmadagi avvalgi e’loningizdan olindi.");
          await loadCover(saved.coverUrl, code, task.signal);
          wait(false);
          return;
        }
      } catch {
        /* Continue with the public catalogs. */
      }
    }
    tell("");
    const timer = setTimeout(() => task.abort(), 11000);
    try {
      const res = await fetch("/api/isbn?code=" + code, {
        signal: task.signal,
      });
      if (res.status === 404) {
        tell("Bu ISBN kataloglarda yo‘q. Nom va muallifni quyida kiriting.");
        await loadCover(undefined, code, task.signal);
        return;
      }
      const book = await res.json();
      if (task.signal.aborted) return;
      if (res.status === 503 && book.missing?.length === 1) {
        tell(
          book.missing[0] +
            " katalogida yozuv yo‘q. Ikkinchi manba vaqtincha ishlamayapti. Nom va muallifni quyida kiriting.",
        );
        await loadCover(undefined, code, task.signal);
        return;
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
      clearTimeout(timer);
      await loadCover(book.coverUrl, code, task.signal);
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
            if (
              isCatalogCover(coverUrl) &&
              canonicalIsbn(value) !== canonicalIsbn(e.target.value)
            )
              setCoverUrl("");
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
      <p role="status">
        {notice}
        {isCatalogCover(coverUrl) ? " Katalog muqovasi qo‘shildi." : ""}
      </p>
    </details>
  );
}
