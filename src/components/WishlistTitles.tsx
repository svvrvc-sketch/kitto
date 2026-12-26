"use client";

import { useState, type FormEvent } from "react";
import type { Book } from "@/types/book";
import Link from "next/link";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { Plus, X, BookOpen, ScanSearch } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const normalizeTitle = (text: string) =>
  text
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[‘’ʻʼ]/g, "'")
    .toLowerCase();

export function WishlistTitles({ books = [] }: { books?: Book[] }) {
  const { user, updateProfile, openAuthModal } = useAuth();
  const titles = user?.wishlistBooks ?? [];
  const [value, setValue] = useState("");
  const [notice, setNotice] = useState("");
  const full = titles.length >= 6;

  const [busy, setBusy] = useState(false);
  async function save(next: string[], message: string) {
    if (!user || busy) return;
    setBusy(true);
    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase
          .from("profiles")
          .update({ wishlist_books: next })
          .eq("id", user.id)
          .select("id")
          .single();
        if (error) throw error;
      }
      updateProfile({ wishlistBooks: next });
      setNotice(message);
      setValue("");
    } catch {
      setNotice("Saqlanmadi. Qayta urinib ko‘ring.");
    } finally {
      setBusy(false);
    }
  }
  const matches = books.filter(
    (b) =>
      b.ownerId !== user?.id &&
      b.status === "active" &&
      titles.some((t) => normalizeTitle(b.title).includes(normalizeTitle(t))),
  );
  function add(event: FormEvent) {
    event.preventDefault();
    const title = value.trim().replace(/\s+/g, " ");
    if (!title || !user || full) return;
    if (titles.some((item) => normalizeTitle(item) === normalizeTitle(title))) {
      setNotice("Bu kitob ro‘yxatda bor.");
      return;
    }
    void save([...titles, title], "Kitob qo‘shildi.");
  }

  return (
    <section className="reading-list">
      <header>
        <h2>O‘qish ro‘yxatim</h2>
        {user && (
          <div className="reading-slots">
            <span>{titles.length} / 6</span>
            {Array.from({length: 6}, (_, i) => (
              <i key={i} aria-hidden="true" data-used={i < titles.length} />
            ))}
          </div>
        )}
        <p>{!user ? "O‘qimoqchi bo‘lgan kitoblaringizni bir joyda saqlang." :
          full ? "Ro‘yxat to‘ldi. Yangi kitob uchun joy bo‘shating." :
          "Ro‘yxat profilingizda boshqalarga ko‘rinadi."}</p>
      </header>
      {user ? (
        <>
          <form onSubmit={add} className="flex gap-2 mt-4">
            <input
              aria-label="Kitob nomi"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setNotice("");
              }}
              disabled={full}
              maxLength={140}
              placeholder="Kitob nomi"
              type="text"
              className="flex-1 min-w-0 px-3 py-3 border bg-stone-50 dark:bg-stone-800"
            />
            <button
              disabled={busy || !value.trim() || full}
              className="flex items-center gap-1 bg-teal-700 text-white px-3 rounded-2xl text-sm disabled:opacity-50"
            >
              <Plus size={16} /> Qo‘shish
            </button>
          </form>
          <p role="status" className="text-sm mt-2">
            {notice}
          </p>
          <ul className="flex flex-wrap gap-2">
            {titles.map((item, index) => (
              <li
                key={index}
                className="flex max-w-full items-center gap-2 rounded-xl bg-teal-50 dark:bg-stone-800 pl-4"
              >
                <BookOpen size={16} aria-hidden className="shrink-0" /><span className="break-words min-w-0">{item}</span>
                <button
                  aria-label={item + " kitobini olib tashlash"}
                  className="p-3 shrink-0"
                  onClick={() => {
                    void save(
                      titles.filter((_, i) => i !== index),
                      "Kitob olib tashlandi.",
                    );
                  }}
                >
                  <X size={17} />
                </button>
              </li>
            ))}
          </ul>
          {!!titles.length && (
            <div className="grid mt-3 gap-2">
              <h3><ScanSearch size={17} aria-hidden />Mos e’lonlar ({matches.length})</h3>
              {matches.map((b) => (
                <Link
                  key={b.id}
                  className="underline"
                  href={"/book/" + encodeURIComponent(b.id)}
                >
                  {b.title} · {b.author}
                </Link>
              ))}
            </div>
          )}
        </>
      ) : (
        <button
          onClick={() =>
            openAuthModal("Istaklar ro‘yxati uchun tizimga kiring")
          }
          className="bg-teal-700 text-white rounded-2xl mt-4 px-5 py-3"
        >
          Tizimga kirish
        </button>
      )}
    </section>
  );
}
