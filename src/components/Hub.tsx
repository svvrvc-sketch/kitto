"use client";
import { durationText } from '@/lib/exchangeDuration';
import {flushNotices} from "@/lib/flushNotices";
import { BackLink } from "@/components/BackLink";
import { KittoImage } from '@/components/KittoImage';
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, ShoppingBag, BookOpen, Heart, ArrowRight, Trash2 } from "lucide-react";
import { supabase, isSupabaseConfigured as online } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

import { useBookmarks } from "./useBookmarks";
import { Header } from "./Header";
import { BottomNav } from "./BottomNav";
import { Requests } from "./Requests";
import { useBlocks } from "./Trust";
import { booksService } from "@/services/db";

import { priceLabel, listingNames } from "@/lib/listings";
import type { Book } from "@/types/book";
import s from "./hub.module.css";

const path = (id: string) => "/book/" + encodeURIComponent(id);
const events: Record<string, string> = {
  wish: "Istagingizdagi kitob topildi",
  follow: "Obunangizda yangi kitob",
  pending: "Yangi so‘rov",
  reserved: "Kitob band qilindi",
  reading: "Kitob topshirildi",
  returned: "Kitob qaytarildi",
  completed: "Topshirildi",
  cancelled: "So‘rov bekor qilindi",
  declined: "So‘rov rad etildi",
};
type EventRow = {
  id: string;
  kind: string;
  book: string;
  title: string;
  seen: boolean;
  created_at: string;
};
type Item = {
  book: string;
  books: {
    title: string;
    owner_name: string;
    owner_id: string;
    status: string;
    swap_term: { priceUZS: number; type: string };
  } | null;
};
export function Toggle({ book, target }: { book?: string; target?: string }) {
  const { user, openAuthModal } = useAuth();
  const [active, set] = useState(false);
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const table = book ? "reader_cart" : "reader_follows",
    field = book ? "book" : "target",
    id = book || target || "";
  useEffect(() => {
    set(false);
    if (!online || !user) return;
    let live = true;
    supabase
      .from(table)
      .select(field)
      .eq(field, id)
      .maybeSingle()
      .then(({ data }) => {
        if (live) set(!!data);
      });
    return () => {
      live = false;
    };
  }, [user, id, field, table]);
  if (target === user?.id && !book) return null;
  async function toggle() {
    if (!user) return openAuthModal("Davom etish uchun tizimga kiring");
    if (!online) return fail("Server bilan aloqa yo‘q.");
    wait(true);
    fail("");
    const q = supabase.from(table);
    const { error } = await (active
      ? q.delete().eq(field, id)
      : book
        ? supabase.from("reader_cart").insert({ book: id })
        : supabase.from("reader_follows").insert({ target: id }));
    if (!error || error.code === "23505") set(!active);
    else fail("Saqlanmadi. Qayta urinib ko‘ring.");
    wait(false);
  }
  return (
    <div className={s.actions} data-cart-action={book ? true : undefined}>
      <button
        className={s.btn}
        aria-pressed={active}
        disabled={busy}
        onClick={toggle}
        type="button"
      >
        {book
          ? active
            ? "Savatchadan olish"
            : "Savatchaga qo‘shish"
          : active
            ? "Obunani bekor qilish"
            : "Obuna bo‘lish"}
      </button>
      {active && book && <Link href="/cart">Savatcha →</Link>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export function Discover() {
  const { savedBookIds, save } = useBookmarks();
  const { user } = useAuth();
  const blocked = useBlocks();
  const [items, set] = useState<Book[]>([]);
  useEffect(() => {
    let live = true;
    booksService.getBooks().then((b) => {
      if (live) set(b);
    });
    return () => {
      live = false;
    };
  }, []);
  const list = items.filter(
    (b) =>
      b.status === "active" &&
      b.ownerId !== user?.id &&
      !blocked.includes(b.ownerId),
  );
  const shown = list
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 10);
  return (
    <section className="market-books" aria-label="Kitoblar">
      {!!list.length && (
          <div className="market-grid">
            {shown.map((b) => {
              const type =
                b.swapTerm?.type || (b.type === "gift" ? "gift" : "permanent");
              return (
                <article key={b.id}>
                  <Link href={path(b.id)}>
                    <div className="market-cover">
                      {b.coverUrl ? (
                        <KittoImage sizes="(max-width: 639px) 46vw, (max-width: 1080px) 30vw, 270px" src={b.coverUrl} alt="" loading="lazy" />
                      ) : (
                        <BookOpen size={36} />
                      )}
                    </div>
                    <strong>
                      {priceLabel(type, b.swapTerm?.priceUZS) ||
                        (b.swapTerm?.exchangeMode==='temporary'?'Almashuv · ' + durationText(b.swapTerm.durationPreset):listingNames[type])}
                    </strong>
                    <h3>{b.title}</h3>
                    <p>{b.author}</p>
                    <span>Ko‘rish</span>
                  </Link>
                  <button
                    type="button"
                    aria-label={b.title + " — saqlash"}
                    aria-pressed={savedBookIds.has(b.id)}
                    onClick={() => save(b.id)}
                  >
                    <Heart
                      size={19}
                      fill={savedBookIds.has(b.id) ? "currentColor" : "none"}
                    />
                  </button>
                </article>
              );
            })}
          </div>
      )}
    </section>
  );
}

function Cart() {
  const [items, set] = useState<Item[]>([]);
  const [loading, load] = useState(true);
  const [busy, wait] = useState(false);
  const [message, say] = useState("");
  const [retry, refresh] = useState(0);
  const [sent, done] = useState(false);
  const blocked = useBlocks();
  useEffect(() => {
    let live = true;
    load(true);
    supabase
      .from("reader_cart")
      .select("book,books(title,owner_name,owner_id,status,swap_term)")
      .returns<Item[]>()
      .then(({ data, error }) => {
        if (!live) return;
        if (error) say("Savatcha yuklanmadi.");
        else set(data || []);
        load(false);
      });
    return () => {
      live = false;
    };
  }, [retry]);
  const valid = (i: Item) =>
    i.books?.status === "active" &&
    i.books.swap_term.type === "sale" &&
    !blocked.includes(i.books.owner_id) &&
    Number(i.books.swap_term.priceUZS) > 0;
  const selection = Object.fromEntries(
    items
      .filter(valid)
      .map((i) => [i.book, Number(i.books?.swap_term.priceUZS)]),
  );
  const total = Object.values(selection).reduce((a, b) => a + b, 0);
  async function submit() {
    wait(true);
    say("");
    const { error, data } = await supabase.rpc("checkout_books", { selection });
    if (error || data !== items.length) {
      say("Savatchani yangilab, narx va so‘rovlarni tekshiring.");
      refresh((v) => v + 1);
    } else {
      set([]);
      void flushNotices();
      done(true);
    }
    wait(false);
  }
  async function remove(book: string) {
    wait(true);
    say("");
    const { error } = await supabase
      .from("reader_cart")
      .delete()
      .eq("book", book);
    if (error) say("Olib tashlanmadi.");
    else set(items.filter((i) => i.book !== book));
    wait(false);
  }
  return (
    <>
      {message && (
        <p role="alert">
          {message}{" "}
          <button
            className={s.btn}
            onClick={() => {
              say("");
              refresh((v) => v + 1);
            }}
          >
            Yangilash
          </button>
        </p>
      )}
      {loading ? (
        <p>Yuklanmoqda…</p>
      ) : sent ? (
        <Link className={s.card} href="/activity#requests">
          So‘rovlar yuborildi. Holatini ko‘rish <ArrowRight size={16} />
        </Link>
      ) : items.length ? (
        <>
          {items.map((i) => (
            <div key={i.book} className={s.card}>
              <Link href={path(i.book)}>
                <div>
                  <h3>{i.books?.title || "E’lon"}</h3>
                  <p>{i.books?.owner_name}</p>
                  <strong>
                    {valid(i)
                      ? priceLabel("sale", selection[i.book])
                      : "Hozir sotuvda yo‘q"}
                  </strong>
                </div>
              </Link>
              <button
                className={s.btn}
                aria-label={(i.books?.title || "Kitob") + "ni olib tashlash"}
                disabled={busy}
                onClick={() => remove(i.book)}
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
          <h2>Jami {priceLabel("sale", total) || "0 so‘m"}</h2>
          <p>
            Har bir kitob uchun egasiga so‘rov yuboriladi. To‘lov va yetkazishni
            sotuvchi bilan kelishasiz.
          </p>
          {items.some((i) => !valid(i)) && (
            <p>Sotuvda bo‘lmagan kitoblarni olib tashlang.</p>
          )}
          <button
            className={s.primary}
            disabled={busy || !items.every(valid)}
            onClick={submit}
          >
            Xarid so‘rovlarini yuborish ({items.length})
          </button>
        </>
      ) : (
        !message && (
          <div className={s.emptyCart}>
            <svg viewBox="0 0 180 144" aria-hidden="true" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M34 63 44 117Q46 128 58 128H122Q134 128 136 117L146 63" fill="var(--wash)"/>
              <path d="M49 77 55 111M131 77 125 111" opacity=".32"/>
              <rect x="25" y="49" width="130" height="14" rx="7" fill="var(--panel)"/>
              <path d="M53 55 78 21Q81 17 85 20T86 27L65 55M127 55 102 21Q99 17 95 20T94 27L115 55" fill="var(--panel)"/>
              <circle cx="59" cy="55" r="2" fill="currentColor" stroke="none"/>
              <circle cx="121" cy="55" r="2" fill="currentColor" stroke="none"/>
              <path d="M68 84q5-1 8-5m28 0q3 4 8 5"/>
              <path d="M73 90v3m34-3v3" strokeWidth="4"/>
              <path d="M82 108q8-9 16 0" strokeWidth="2.4"/>
              <path d="M114 95q-7 9 0 10 7-1 0-10Z" fill="currentColor" stroke="none" opacity=".65"/>
              <path d="M27 36l-7-5m17-3-3-8m119 16 7-5m-17-3 3-8" opacity=".55"/>
            </svg>
            <h2>Savatingiz hozircha bo‘sh</h2>
            <Link href="/catalog/sale">Kitob tanlash <ArrowRight size={17} /></Link>
          </div>
        )
      )}
    </>
  );
}

function Activity({ uid }: { uid: string }) {
  const [rows, set] = useState<EventRow[]>([]);
  const [error, fail] = useState(false);
  const [loading, wait] = useState(true);
  const [unread, filter] = useState(false);
  const [version, refresh] = useState(0);
  useEffect(() => {
    let live = true;
    const reload = () => {
      supabase
        .from("reader_activity")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100)
        .then(({ data, error }) => {
          if (live) {
            fail(!!error);
            set(data || []);
            wait(false);
          }
        });
    };
    reload();
    window.addEventListener("focus", reload);
    return () => {
      live = false;
      window.removeEventListener("focus", reload);
    };
  }, [version]);
  async function mark(ids: string[]) {
    const { error } = await supabase
      .from("reader_activity")
      .update({ seen: true })
      .in("id", ids);
    if (error) fail(true);
    else
      set((old) =>
        old.map((r) => (ids.includes(r.id) ? { ...r, seen: true } : r)),
      );
  }
  const pending = rows.filter((r) => !r.seen);
  const list = unread ? pending : rows;
  return (
    <>
      <Requests uid={uid} />
      <div className={s.actions}>
        <h2>Bildirishnomalar</h2>
        <button
          className={s.btn}
          aria-pressed={unread}
          onClick={() => filter(!unread)}
        >
          O‘qilmagan ({pending.length})
        </button>
        {!!pending.length && (
          <button
            className={s.btn}
            onClick={() => mark(pending.map((r) => r.id))}
          >
            O‘qildi deb belgilash
          </button>
        )}
      </div>
      {loading ? (
        <p>Yuklanmoqda…</p>
      ) : error ? (
        <button className={s.btn} onClick={() => refresh((v) => v + 1)}>
          Yuklanmadi. Qayta urinish
        </button>
      ) : !list.length ? (
        <p>Bildirishnomalar yo‘q.</p>
      ) : (
        list.map((r) => (
          <div className={s.card} key={r.id}>
            <Link
              href={
                ["wish", "follow"].includes(r.kind)
                  ? path(r.book)
                  : "/activity#requests"
              }
              onClick={() => {
                if (!r.seen) void mark([r.id]);
              }}
            >
              <Bell size={17} fill={r.seen ? "none" : "currentColor"} />
              <div>
                <h3>{r.title}</h3>
                <p>
                  {events[r.kind]} ·{" "}
                  {new Date(r.created_at).toLocaleDateString("uz-UZ")}
                </p>
              </div>
            </Link>
          </div>
        ))
      )}
    </>
  );
}
export function Hub({ cart = false }: { cart?: boolean }) {
  const { user, openAuthModal } = useAuth();
  return (
    <>
      <Header hideLogin />
      <main className={s.main}>
        <div className="menu-title"><BackLink compact /><h1>{cart ? "Savatcha" : "Faoliyatim"}</h1></div>
        {!user ? (
          <section className={s.guest}>
            {cart ? <ShoppingBag size={30} /> : <Bell size={30} />}
            <h2>{cart ? "Savatdagi kitoblaringiz" : "Takliflar va xabarlar"}</h2>
            <p>{cart ? "Tanlagan kitoblaringizni ko‘rish va xaridni davom ettirish uchun tizimga kiring." : "Takliflar va almashuvlaringizni kuzatish uchun tizimga kiring."}</p>
            <button className={s.primary} onClick={() => openAuthModal("Davom etish uchun tizimga kiring")}>Tizimga kirish</button>
            <Link href="/catalog">Katalogga o‘tish</Link>
          </section>
        ) : !online ? (
          <p>Serverga ulanish sozlanmagan.</p>
        ) : cart ? (
          <Cart key={user.id} />
        ) : (
          <Activity uid={user.id} key={user.id} />
        )}
      </main>
      <BottomNav />
    </>
  );
}
