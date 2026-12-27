"use client";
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
      <Link href="/activity#requests">So‘rov yuborildi · So‘rovlarim</Link>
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
          {total > 0 && Number.isSafeInteger(total) && (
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
}: {
  uid: string;
  kind?: SwapType;
  incoming?: boolean;
}) {
  const [names, setNames] = useState<Record<string, string>>({});
  const [filter, choose] = useState("all");
  const [loading, loadingSet] = useState(true);
  const [rows, setRows] = useState<Ticket[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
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
      const { data: people } = await supabase
        .from("profiles")
        .select("id,name")
        .in("id", ids);
      setNames(Object.fromEntries((people || []).map((p) => [p.id, p.name])));
    }
  }, [kind, uid, incoming]);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);
  if (!isSupabaseConfigured) return null;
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
  return (
    <details
      id="requests"
      className="my-3 rounded-2xl border p-3 text-sm scroll-mt-24"
      open={
        (typeof window !== "undefined" &&
          window.location.hash === "#requests") ||
        !!error
      }
    >
      <summary className="cursor-pointer">
        {incoming ? "Xarid so‘rovlari" : "So‘rovlarim"} (
        {
          rows.filter((r) =>
            ["pending", "reserved", "reading"].includes(r.state),
          ).length
        }{" "}
        faol)
      </summary>
      {error && <p role="alert">{error}</p>}
      <button
        className={btn + " mt-2"}
        disabled={busy}
        onClick={() => {
          setError("");
          void load();
        }}
      >
        Yangilash
      </button>
      <div className="flex flex-wrap gap-2 mt-2">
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
            className={
              btn + " aria-pressed:bg-teal-700 aria-pressed:text-white"
            }
            aria-pressed={filter === key}
            onClick={() => choose(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {loading && <p role="status">Yuklanmoqda…</p>}
      {!loading && !visible.length && !error && (
        <p className="mt-2">Hozircha so‘rovlar yo‘q.</p>
      )}
      {visible.map((r) => {
        const owner = r.owner_id === uid;
        const action = (key: string, label: string) => (
          <button
            className={btn}
            disabled={busy}
            onClick={() => change(r.id, key)}
          >
            {label}
          </button>
        );
        return (
          <article
            className="grid gap-2 mt-3 pt-3 border-t break-words"
            key={r.id}
          >
            <Link href={"/book/" + encodeURIComponent(r.book)}>
              {r.title} · {listingNames[r.kind]}
            </Link>
            <Link
              className="underline"
              href={
                "/user/" + encodeURIComponent(owner ? r.reader_id : r.owner_id)
              }
            >
              {owner ? "So‘rovchi" : "Kitob egasi"} ·{" "}
              {names[owner ? r.reader_id : r.owner_id] || "Profilni ochish"}
            </Link>
            <p>
              {states[r.state]} {r.days && " · " + r.days + " kun"}{" "}
              {r.total > 0 && " · " + money(r.total)}
            </p>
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
            <div className="flex flex-wrap gap-2">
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
    </details>
  );
}
