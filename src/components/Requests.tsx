"use client";
import { ArrowDownLeft, ArrowUpRight, BookOpen, ChevronRight, Inbox, RefreshCw, UserRound } from "lucide-react";
import { KittoImage } from "./KittoImage";
import s from "./requests.module.css";
import {flushNotices} from "@/lib/flushNotices";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { listingNames, priced } from "@/lib/listings";
import type { Book, SwapType } from "@/types/book";
import { booksService } from "@/services/db";

const money = (n: number) =>
  String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " so‘m";
const labels = {
  sale: "Xarid so‘rovini yuborish",
  rent: "Ijaraga so‘rash",
  temporary: "Mutolaa uchun so‘rash",
  gift: "Sovg‘aga so‘rash",
  permanent: "Almashish",
};
const states = {
  pending: "Javob kutilmoqda",
  reserved: "Band qilindi",
  reading: "O‘qishda",
  returned: "Qaytarildi",
  completed: "Topshirildi",
  cancelled: "Bekor qilindi",
  declined: "Rad etildi",
};
type Ticket = {
  id: string;
  book: string;
  title: string;
  kind: SwapType;
  state: keyof typeof states;
  owner_id: string;
  reader_id: string;
  days: number | null;
  total: number;
  due_at: string | null;
};
const btn = "px-3 py-2 min-h-10 rounded-xl border text-sm disabled:opacity-50";
export function RequestBook({ book }: { book: Book }) {
  const { isAuthenticated, openAuthModal } = useAuth();
  const [days, setDays] = useState("7");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const kind = book.swapTerm.type;
  const total =
    (book.swapTerm.priceUZS || 0) * (kind === "rent" ? Number(days) : 1);
  if (sent)
    return (
      <Link href="/activity/requests">So‘rov yuborildi · So‘rovlarim</Link>
    );
  return (
    <form
      className="grid gap-2 text-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!isAuthenticated)
          return openAuthModal("So‘rov uchun tizimga kiring");
        if (!isSupabaseConfigured)
          return setError("Serverga ulanish sozlanmagan.");
        setBusy(true);
        setError("");
        try {
          const { error, data } = await supabase.rpc("request_book", {
            item: book.id,
            mode: kind,
            period: kind === "rent" ? Number(days) : null,
            quote: priced(kind) ? total : 0,
          });
          if (error?.code === "23505")
            setError("Sizda faol so‘rov bor. Kabinetni tekshiring.");
          else if (error || !data) throw error;
          else { void flushNotices(); setSent(true); }
        } catch {
          setError(
            "So‘rov yuborilmadi. E’lonni yangilab qayta urinib ko‘ring.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      {kind === "rent" && (
        <label>
          Ijara muddati (kun){" "}
          <input
            className="bg-transparent border rounded-lg p-2 w-20"
            type="number"
            min="1"
            max="365"
            required
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
        </label>
      )}
      {priced(kind) && (
        <p>
          {kind === "rent" && total > 0 && Number.isSafeInteger(total) && (
            <>Jami {money(total)}. </>
          )}
          To‘lov egasi bilan bevosita kelishiladi.
        </p>
      )}
      <button className={btn} disabled={busy}>
        {busy ? "Yuborilmoqda…" : labels[kind]}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
export function Requests({
  uid,
  kind,
  incoming,
  shortcut,
}: {
  uid: string;
  kind?: SwapType;
  incoming?: boolean;
  shortcut?: boolean;
}) {
  const [count, setCount] = useState(0);
  const [covers, setCovers] = useState<Record<string,string>>({});
  const [names, setNames] = useState<Record<string, string>>({});
  const [filter, choose] = useState("all");
  const [loading, loadingSet] = useState(true);
  const [rows, setRows] = useState<Ticket[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (shortcut) {
      const {data} = await supabase.from("book_requests").select("state").in("state",["pending","reserved","reading"]);
      setCount(data?.length ?? 0);
      return;
    }
    let q = supabase
      .from("book_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (kind) q = q.eq("kind", kind);
    if (incoming) q = q.eq("owner_id", uid);
    const { data, error } = await q;
    loadingSet(false);
    if (error) {
      setError("So‘rovlar yuklanmadi.");
      return;
    }
    const tickets: Ticket[] = data || [];
    setRows(
      tickets.sort((a, b) => {
        const priority = (r: Ticket) =>
          r.state === "reading" && r.due_at ? Date.parse(r.due_at) : Infinity;
        return priority(a) - priority(b);
      }),
    );
    const ids = Array.from(
      new Set(
        tickets.map((t) => (t.owner_id === uid ? t.reader_id : t.owner_id)),
      ),
    );
    if (ids.length) {
      const [{data: people}, {data: books}] = await Promise.all([
        supabase.from("profiles").select("id,name").in("id", ids),
        supabase.from("books").select("id,cover_url").in("id", Array.from(new Set(tickets.map(t=>t.book)))),
      ]);
      setCovers(Object.fromEntries((books || []).map(b=>[b.id,b.cover_url])));
      setNames(Object.fromEntries((people || []).map((p) => [p.id, p.name])));
    }
  }, [kind, uid, incoming, shortcut]);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);
  if (!isSupabaseConfigured) return null;
  const active = rows.filter(r=>["pending","reserved","reading"].includes(r.state)).length;
  if (shortcut) return (
    <Link className={s.shortcut} href="/activity/requests">
      <Inbox size={17}/>So‘rovlarim{count > 0 && <span>{count}</span>}
    </Link>
  );
  const visible = rows.filter(
    (r) =>
      filter === "all" ||
      (filter === "in"
        ? r.owner_id === uid
        : filter === "out"
          ? r.reader_id === uid
          : ["pending", "reserved", "reading"].includes(r.state)),
  );
  async function change(ticket: string, action: string) {
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase.rpc("change_request", {
        ticket,
        action,
      });
      if (error) setError("Holat o‘zgarmadi. So‘rovni qayta tekshiring.");
      else {
        void flushNotices();
        booksService.clearCache();
        window.history.replaceState(window.history.state, "", "#requests");
        window.location.reload();
        return;
      }
      await load();
    } catch {
      setError("Ulanishni tekshiring.");
    } finally {
      setBusy(false);
    }
  }
  const content = (
    <div className={s.list}>
      {error && <p role="alert">{error}</p>}
      <div className={s.tabs} role="group" aria-label="So‘rovlarni saralash">
        {[
          ["all", "Barchasi"],
          ["active", "Faol"],
          ...(incoming
            ? []
            : [
                ["in", "Kelgan"],
                ["out", "Yuborilgan"],
              ]),
        ].map(([key, label]) => (
          <button
            key={key}
            aria-pressed={filter === key}
            onClick={() => choose(key)}
          >
            {label}
          </button>
        ))}
        <button title="Yangilash" aria-label="Yangilash" disabled={busy || loading} onClick={()=>{
          setError(""); loadingSet(true); void load();
        }}><RefreshCw size={16}/></button>
      </div>
      {loading && <p role="status">Yuklanmoqda…</p>}
      {!loading && !visible.length && !error && (
        <div className={s.empty+" kit-no-results"}><Inbox size={40} strokeWidth={1.4}/>Hozircha so‘rovlar yo‘q.</div>
      )}
      {visible.map((r) => {
        const owner = r.owner_id === uid;
        const action = (key: string, label: string) => (
          <button
            data-secondary={key==="cancel" || key==="decline"}
            disabled={busy}
            onClick={() => change(r.id, key)}
          >
            {label}
          </button>
        );
        return (
          <article key={r.id} className={s.ticket}>
            <Link className={s.book} href={"/book/" + encodeURIComponent(r.book)}>
              {covers[r.book] ? <KittoImage src={covers[r.book]} width={66} height={94} alt=""/> : <BookOpen size={26}/>}
              <div>
                <small>{owner ? <ArrowDownLeft size={15}/> : <ArrowUpRight size={15}/>}
                  {owner ? "Kelgan" : "Yuborilgan"} · {listingNames[r.kind]}
                </small>
                <h2>{r.title}</h2>
              </div>
            </Link>
            <div className={s.meta}>
              <span data-state={r.state}>{states[r.state]}</span>
              {r.total > 0 && <strong>{money(r.total)}</strong>}
              {!!r.days && <small>{r.days} kun</small>}
            </div>
            <Link className={s.peer} href={"/user/"+encodeURIComponent(owner ? r.reader_id : r.owner_id)}>
              <UserRound size={16}/>
              <span>{owner ? "So‘rovchi" : "Kitob egasi"}</span>
              <b>{names[owner ? r.reader_id : r.owner_id] || "Profilni ochish"}</b>
              <ChevronRight size={15}/>
            </Link>
            {r.due_at && r.state === "reading" && (
              <p>
                {Date.parse(r.due_at) < Date.now()
                  ? "Muddat o‘tgan"
                  : Date.parse(r.due_at) - Date.now() < 86400000
                    ? "24 soatdan kam vaqt qoldi"
                    : "Qaytarish sanasi"}{" "}
                · {new Date(r.due_at).toLocaleDateString("uz-UZ")}
              </p>
            )}
            <div className={s.actions}>
              {r.state === "pending" && owner && (
                <>
                  {action("accept", "Qabul qilish")}
                  {action("decline", "Rad etish")}
                </>
              )}
              {r.state === "reserved" &&
                !owner &&
                action("receive", "Kitobni oldim")}
              {(r.state === "reserved" || (r.state === "pending" && !owner)) &&
                action("cancel", "Bekor qilish")}
              {r.state === "reading" &&
                owner &&
                action("return", "Qaytarib oldim")}
            </div>
          </article>
        );
      })}
    </div>
  );
  if (!kind) return <section id="requests">{content}</section>;
  return (
    <details id="requests" className={s.inline} open={!!error || (typeof window !== "undefined" && location.hash === "#requests")}>
      <summary><Inbox size={17}/>{incoming ? "Xarid so‘rovlari" : "So‘rovlarim"}{active > 0 && <span>{active}</span>}<ChevronRight size={16}/></summary>
      {content}
    </details>
  );
}
