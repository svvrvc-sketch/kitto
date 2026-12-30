"use client";
import { durationText } from '@/lib/exchangeDuration';
import { BackLink } from "@/components/BackLink";
import { KittoImage } from '@/components/KittoImage';
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, BookOpen, Bookmark } from "lucide-react";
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
  wish: "Siz izlagan kitob topildi",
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
export function Toggle({ target }: { target: string }) {
  const { user, openAuthModal } = useAuth();
  const [active, set] = useState(false);
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const table = "reader_follows", field = "target", id = target;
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
  if (target === user?.id ) return null;
  async function toggle() {
    if (!user) return openAuthModal("Davom etish uchun tizimga kiring");
    if (!online) return fail("Server bilan aloqa yo‘q.");
    wait(true);
    fail("");
    const q = supabase.from(table);
    const { error } = await (active
      ? q.delete().eq(field, id)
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
        {active
            ? "Obunani bekor qilish"
            : "Obuna bo‘lish"}
      </button>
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
                    <Bookmark strokeWidth={1.55}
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

function EmptyNotifications() {
  return (
    <div className={s.emptyNotifications} role="status">
      <svg viewBox="0 0 144 120" width="144" height="120" fill="none" aria-hidden="true">
        <circle cx="72" cy="59" r="51" fill="currentColor" opacity=".08"/>
        <circle cx="72" cy="59" r="43" stroke="currentColor" opacity=".18" strokeDasharray="2 6"/>
        <g transform="rotate(-12 72 58)" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
          <circle cx="72" cy="31" r="5"/>
          <path d="M64 82a8 8 0 0 0 16 0" stroke="#d99549"/>
          <path d="M47 78q-5 0-2-5c5-6 6-10 6-18a21 21 0 0 1 42 0c0 8 1 12 6 18q3 5-2 5Z" fill="var(--panel)"/>
          <path d="M59 54q1-9 9-12" opacity=".5"/>
        </g>
        <path d="M113 17q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10M24 70q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7" fill="#d99549"/>
        <circle cx="119" cy="83" r="3" fill="currentColor" opacity=".65"/>
      </svg>
      <p>Sizda bildirishnoma mavjud emas</p>
    </div>
  );
}

function Activity() {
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

      {rows.length > 0 && !error && <div className={s.actions}>
        <h2 className="sr-only">Bildirishnomalar</h2>
        {(pending.length > 0 || unread) && (
        <button
          className={s.btn}
          aria-pressed={unread}
          onClick={() => filter(!unread)}
        >
          {unread ? 'Barchasi' : `O‘qilmagan (${pending.length})`}
        </button>
        )}
        {!!pending.length && (
          <button
            className={s.btn}
            onClick={() => mark(pending.map((r) => r.id))}
          >
            O‘qildi deb belgilash
          </button>
        )}
      </div>}
      {loading ? (
        <p>Yuklanmoqda…</p>
      ) : error ? (
        <button className={s.btn} onClick={() => refresh((v) => v + 1)}>
          Yuklanmadi. Qayta urinish
        </button>
      ) : !rows.length ? (
        <EmptyNotifications />
      ) : !list.length ? (
        <p>O‘qilmagan bildirishnomalar yo‘q.</p>
      ) : (
        list.map((r) => (
          <div className={s.card} key={r.id}>
            <Link
              href={
                ["wish", "follow"].includes(r.kind)
                  ? path(r.book)
                  : "/activity/requests"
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
export function Hub({requests = false}: {requests?: boolean}) {
  const router = useRouter();
  useEffect(() => {
    if (requests) return;
    const redirect = () => {
      if (location.hash === "#requests") router.replace("/activity/requests");
    };
    redirect();
    window.addEventListener("hashchange", redirect);
    return () => window.removeEventListener("hashchange", redirect);
  }, [requests, router]);
  const { user, openAuthModal } = useAuth();
  return (
    <>
      <Header hideLogin />
      <main className={s.main}>
        <div className="menu-title">
          <BackLink compact fallback={requests ? "/activity" : "/"} />
          <h1>{requests ? "So‘rovlarim" : "Bildirishnoma"}</h1>
          {!requests && user && online && <Requests uid={user.id} shortcut />}
        </div>
        {!user ? (
          <section className={s.guest}>
            {<Bell size={30} />}
            <h2>{"Takliflar va xabarlar"}</h2>
            <p>{"Takliflar va almashuvlaringizni kuzatish uchun tizimga kiring."}</p>
            <button className={s.primary} onClick={() => openAuthModal("Davom etish uchun tizimga kiring")}>Tizimga kirish</button>
            <Link href="/catalog">Katalogga o‘tish</Link>
          </section>
        ) : !online ? (
          <p>Serverga ulanish sozlanmagan.</p>
        ) : (
          requests ? <Requests uid={user.id} key={user.id} /> : <Activity key={user.id} />
        )}
      </main>
      <BottomNav />
    </>
  );
}
