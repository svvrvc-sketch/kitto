"use client";
import { useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { Store, BookOpen, ArrowLeft, Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { priceLabel } from "@/lib/listings";
import { Header } from "./Header";
import { BottomNav } from "./BottomNav";
import { Requests } from "./Requests";
import { useBlocks } from "./Trust";
import styles from "./shops.module.css";

type Shop = {
  owner_id: string;
  name: string;
  city: string;
  description: string;
  published: boolean;
};
type Stock = {
  id: string;
  title: string;
  author: string;
  cover_url: string | null;
  status: string;
  swap_term: { priceUZS: number };
};
const fields = "owner_id,name,city,description,published";
const url = (owner: string) => "/shops/" + encodeURIComponent(owner);

export function ShopLink({ owner }: { owner: string }) {
  const [shop, set] = useState<Shop | null>(null);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let live = true;
    supabase
      .from("bookshops")
      .select(fields)
      .eq("owner_id", owner)
      .eq("published", true)
      .maybeSingle()
      .then(({ data }) => {
        if (live) set(data);
      });
    return () => {
      live = false;
    };
  }, [owner]);
  return shop?.owner_id === owner ? (
    <Link className={styles.link} href={url(owner)}>
      <Store size={17} />
      {shop.name}
    </Link>
  ) : null;
}

function Editor({ shop, done }: { shop?: Shop; done: (shop: Shop) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (key: string) =>
      String(form.get(key) || "")
        .trim()
        .replace(/\s+/g, " ");
    const payload = {
      name: value("name"),
      city: value("city"),
      description: value("description"),
      published: form.has("published"),
    };
    if (payload.name.length < 3 || payload.city.length < 2)
      return setError("Nom va shaharni to‘liq kiriting.");
    setBusy(true);
    setError("");
    try {
      const table = supabase.from("bookshops");
      const { data, error } = await (
        shop
          ? table.update(payload).eq("owner_id", shop.owner_id)
          : table.insert(payload)
      )
        .select(fields)
        .single();
      if (error?.code === "23505")
        return setError("Bu nom yoki hisob bilan do‘kon allaqachon ochilgan.");
      if (error || !data) throw error;
      done(data);
    } catch {
      setError("Saqlanmadi. Ulanish va hisobingizni tekshiring.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className={styles.panel} onSubmit={save}>
      <label>
        Do‘kon nomi
        <input
          name="name"
          placeholder="Masalan, Ziyo kitoblari"
          defaultValue={shop?.name}
          minLength={3}
          maxLength={60}
          required
        />
      </label>
      <label>
        Shahar yoki tuman
        <input
          name="city"
          defaultValue={shop?.city}
          required
          minLength={2}
          maxLength={80}
        />
      </label>
      <label>
        Do‘kon haqida
        <textarea
          name="description"
          rows={3}
          maxLength={400}
          placeholder="Kitob turlari, yetkazib berish va ish vaqti"
          defaultValue={shop?.description}
        />
      </label>
      <label>
        <input
          type="checkbox"
          name="published"
          defaultChecked={shop?.published ?? true}
        />{" "}
        Do‘konni hammaga ko‘rsatish
      </label>
      <p>
        Do‘konda barcha faol sotuv e’lonlaringiz ko‘rinadi. Do‘konni
        yashirsangiz ham e’lonlar katalogda qoladi.
      </p>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className={styles.primary}>
        {busy ? "Saqlanmoqda…" : shop ? "Saqlash" : "Do‘kon ochish"}
      </button>
    </form>
  );
}

export function Shops({
  seller = false,
  id,
}: {
  seller?: boolean;
  id?: string;
}) {
  const { user, openAuthModal } = useAuth();
  const owner = seller ? user?.id : id;
  const blocked = useBlocks();
  const [query, setQuery] = useState("");
  const [version, refresh] = useState(0);
  const [editing, edit] = useState(false);
  const [loading, wait] = useState(true);
  const [failed, fail] = useState(false);
  const [shops, set] = useState<Shop[]>([]);
  const [stock, items] = useState<Stock[]>([]);
  const [notice, say] = useState("");
  useEffect(() => {
    let live = true;
    async function load() {
      wait(true);
      fail(false);
      items([]);
      set([]);
      try {
        if (seller && !owner) return;
        if (!isSupabaseConfigured) throw Error();
        let q = supabase.from("bookshops").select(fields).order("name");
        if (owner) q = q.eq("owner_id", owner);
        if (!seller) q = q.eq("published", true);
        const { data, error } = await q;
        if (error) throw error;
        if (!live) return;
        set(data || []);
        if (owner && data?.length) {
          let books = supabase
            .from("books")
            .select("id,title,author,cover_url,status,swap_term")
            .eq("owner_id", owner)
            .eq("swap_term->>type", "sale")
            .order("created_at", { ascending: false });
          if (!seller) books = books.eq("status", "active");
          const result = await books;
          if (result.error) throw result.error;
          if (live) items(result.data || []);
        }
      } catch {
        if (live) fail(true);
      } finally {
        if (live) wait(false);
      }
    }
    void load();
    return () => {
      live = false;
    };
  }, [owner, seller, version]);
  const shop = shops.find((s) => s.owner_id === owner);
  const matches = (s: string) =>
    s.toLowerCase().includes(query.trim().toLowerCase());
  const list = shops.filter(
    (s) => !blocked.includes(s.owner_id) && matches(s.name + " " + s.city),
  );
  const books = stock.filter((b) => matches(b.title + " " + b.author));
  const search = (
    <input
      type="search"
      aria-label="Qidirish"
      placeholder={owner ? "Kitob yoki muallif" : "Do‘kon nomi yoki shahar"}
      value={query}
      onChange={(e) => setQuery(e.target.value)}
    />
  );
  return (
    <>
      <Header />
      <main className={styles.main}>
        <div className={styles.row}>
          <Link href={owner || seller ? "/shops" : "/catalog/sale"}>
            <ArrowLeft size={16} />
            {owner || seller ? "Do‘konlar" : "Sotib olish"}
          </Link>
          {!seller && (
            <Link className={styles.primary} href="/seller">
              <Store size={17} />
              Sotuvchi kabineti
            </Link>
          )}
        </div>
        <h1>
          {seller
            ? "Sotuvchi kabineti"
            : id
              ? shop && !blocked.includes(id)
                ? shop.name
                : "Kitob do‘koni"
              : "Kitob do‘konlari"}
        </h1>
        {notice && <p role="status">{notice}</p>}
        {seller && !user ? (
          <div className={styles.panel}>
            <p>
              Kitob do‘koningizni ochish va sotuvlarni boshqarish uchun tizimga
              kiring.
            </p>
            <button
              className={styles.primary}
              onClick={() =>
                openAuthModal("Do‘kon ochish uchun tizimga kiring")
              }
            >
              Kirish
            </button>
          </div>
        ) : loading ? (
          <p role="status">Yuklanmoqda…</p>
        ) : failed ? (
          <div role="alert">
            Ma’lumot yuklanmadi.{" "}
            <button onClick={() => refresh((v) => v + 1)}>Qayta urinish</button>
          </div>
        ) : !owner ? (
          <>
            {search}
            <div className={styles.grid}>
              {list.map((s) => (
                <Link
                  className={styles.panel}
                  key={s.owner_id}
                  href={url(s.owner_id)}
                >
                  <Store size={22} />
                  <h2>{s.name}</h2>
                  <p>{s.city}</p>
                </Link>
              ))}
            </div>
            {!list.length && (
              <p>
                {query
                  ? "Mos do‘kon topilmadi."
                  : "Hozircha ochiq do‘kon yo‘q."}
              </p>
            )}
          </>
        ) : seller && (!shop || editing) ? (
          <>
            {shop && <button onClick={() => edit(false)}>Bekor qilish</button>}
            <Editor
              key={owner}
              shop={shop}
              done={(s) => {
                set([s]);
                edit(false);
                say(shop ? "O‘zgarishlar saqlandi." : "Do‘kon ochildi.");
                refresh((v) => v + 1);
              }}
            />
          </>
        ) : !shop || blocked.includes(owner) ? (
          <p>Do‘kon topilmadi yoki yashirilgan.</p>
        ) : (
          <>
            <section className={styles.panel}>
              {seller && (
                <h2>
                  {shop.name} · {shop.published ? "Ochiq" : "Yashirilgan"}
                </h2>
              )}
              <p>{shop.city}</p>
              {shop.description && <p>{shop.description}</p>}
              {seller ? (
                <div className={styles.row}>
                  <Link
                    className={styles.primary}
                    href="/add-book?section=sale&from=seller"
                  >
                    <Plus size={16} />
                    Kitob joylash
                  </Link>
                  <button
                    onClick={() => {
                      say("");
                      edit(true);
                    }}
                  >
                    Tahrirlash
                  </button>
                  {shop.published && (
                    <Link href={url(owner)}>Do‘konni ko‘rish</Link>
                  )}
                </div>
              ) : (
                <Link href={"/user/" + encodeURIComponent(owner)}>
                  Sotuvchi profili
                </Link>
              )}
            </section>
            {seller && (
              <Requests key={owner} uid={owner} kind="sale" incoming />
            )}
            <h2>
              {seller ? "Sotuv e’lonlarim" : "Sotuvdagi kitoblar"} (
              {stock.length})
            </h2>
            {!!stock.length && search}
            {!books.length && (
              <p>{query ? "Kitob topilmadi." : "Hozircha kitob yo‘q."}</p>
            )}
            <div className={styles.grid}>
              {books.map((b) => (
                <Link
                  key={b.id}
                  href={"/book/" + encodeURIComponent(b.id)}
                  className={styles.item}
                >
                  {b.cover_url ? (
                    <img
                      loading="lazy"
                      alt=""
                      src={b.cover_url}
                      width={60}
                      height={84}
                    />
                  ) : (
                    <BookOpen size={34} />
                  )}
                  <div>
                    <h3>{b.title}</h3>
                    <p>{b.author}</p>
                    <strong>{priceLabel("sale", b.swap_term.priceUZS)}</strong>
                    {seller && (
                      <p>
                        {b.status === "active"
                          ? "Sotuvda"
                          : b.status === "in_exchange"
                            ? "Band"
                            : "Yakunlangan"}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </main>
      <BottomNav unreadChatCount={0} />
    </>
  );
}
