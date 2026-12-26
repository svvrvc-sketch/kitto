"use client";
import { BackLink } from "@/components/BackLink";
import { KittoImage } from '@/components/KittoImage';
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, BookOpen, Heart, ArrowRight, Trash2, Clock3, Flame, Sparkles } from "lucide-react";
import { supabase, isSupabaseConfigured as online } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

import { useBookmarks } from "./useBookmarks";
import { Header } from "./Header";
import { BottomNav } from "./BottomNav";
import { Requests } from "./Requests";
import { useBlocks } from "./Trust";
import { booksService } from "@/services/db";
import { score } from "@/lib/reader";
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
    <div className={s.actions}>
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
  const [mode, choose] = useState("new");
  const [popular, counts] = useState<Record<string, number>>({});
  const [failure, fail] = useState(false);
  useEffect(() => {
    let live = true;
    booksService.getBooks().then((b) => {
      if (live) set(b);
    });
    if (online)
      supabase.rpc("kitto_popular").then(({ data, error }) => {
        if (live) {
          if (error) fail(true);
          else
            counts(
              Object.fromEntries(
                (data || []).map((r: { book: string; total: number }) => [
                  r.book,
                  r.total,
                ]),
              ),
            );
        }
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
  const rank = (b: Book) =>
    mode === "new"
      ? 1
      : mode === "popular"
        ? popular[b.id] || 0
        : score(b, user);
  const shown = list
    .filter(rank)
    .sort(
      (a, b) =>
        rank(b) - rank(a) || Date.parse(b.createdAt) - Date.parse(a.createdAt),
    )
    .slice(0, 10);
  return (
    <section className="market-books" aria-label="Kitoblar">
      {!!list.length && (
        <>
          <div className="book-filters" role="group" aria-label="Kitoblarni saralash">
            {([
              ["new", "Yangi", Clock3],
              ["popular", "Mashhur", Flame],
              ["personal", "Siz uchun", Sparkles],
            ] as const).map(([key, label, Icon]) => (
              <button
                type="button"
                key={key}
                aria-pressed={mode === key}
                onClick={() => choose(key)}
              >
                <Icon size={17} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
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
                        (b.swapTerm?.exchangeMode==='temporary'?'Almashuv · 14 kun':listingNames[type])}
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
          {!shown.length &&
            (mode === "personal" ? (
              <Link href="/wishlist">
                Mos kitob topilmadi. Istaklaringizni kiriting{" "}
                <ArrowRight size={15} />
              </Link>
            ) : (
              <p>
                {failure
                  ? "Mashhur kitoblar yuklanmadi."
                  : "Hali saqlangan kitoblar yo‘q."}
              </p>
            ))}
        </>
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
          <Link className={s.card} href="/catalog/sale">
            Savatchangiz bo‘sh. Kitob tanlash <ArrowRight size={16} />
          </Link>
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
      <Header />
      <main className={s.main}>
        <div className="menu-title"><BackLink compact /><h1>{cart ? "Savatcha" : "Faoliyatim"}</h1></div>
        {!user ? (
          <button
            className={s.primary}
            onClick={() => openAuthModal("Davom etish uchun tizimga kiring")}
          >
            Tizimga kirish
          </button>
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
