"use client";
import { BackLink } from "@/components/BackLink";
import { KittoImage } from '@/components/KittoImage';
import { useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { Store, BookOpen, Plus, ChevronRight, MapPin, Search, SlidersHorizontal, Clock, Truck, Tags, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  BOOK_CATEGORIES,
  normalizeBookCategory,
  formatBookCondition,
} from "@/lib/book-constants";
import { UZBEKISTAN_REGIONS } from "@/lib/regions";
import { norm } from "@/lib/reader";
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
  region: string;
  format: string;
  hours: string;
  genres: string[];
  delivery: string[];
};
type Stock = {
  id: string;
  title: string;
  author: string;
  cover_url: string | null;
  status: string;
  category: string;
  condition: string;
  swap_term: { priceUZS: number };
};
const fields =
  "owner_id,name,city,description,published,region,format,hours,genres,delivery";
const regions = UZBEKISTAN_REGIONS.map((r) => r.name);
const formats = ["Onlayn", "An’anaviy", "Onlayn va an’anaviy"];
const delivery = ["Olib ketish", "Shahar bo‘ylab", "O‘zbekiston bo‘ylab"];
const options = (values: readonly string[]) =>
  values.map((v) => (
    <option key={v} value={v}>
      {v}
    </option>
  ));
const states: Record<string, string> = {
  active: "Sotuvda",
  in_exchange: "Band",
  swapped: "Yakunlangan",
};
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
      region: value("region"),
      format: value("format"),
      hours: value("hours"),
      genres: form.getAll("genres").map(String),
      delivery: form.getAll("delivery").map(String),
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
      <div className={styles.controls}>
        <label>
          Viloyat
          <select name="region" defaultValue={shop?.region || ""}>
            <option value="">Hududni tanlang</option>
            {options(regions)}
          </select>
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
          Do‘kon turi
          <select name="format" defaultValue={shop?.format || ""}>
            <option value="">Tanlang</option>
            {options(formats)}
          </select>
        </label>
        <label>
          Ish vaqti
          <input
            name="hours"
            defaultValue={shop?.hours}
            placeholder="Du–Sha, 09:00–18:00"
            maxLength={80}
          />
        </label>
      </div>
      <fieldset>
        <legend>Yetkazib berish</legend>
        <div className={styles.choices}>
          {delivery.map((d) => (
            <label key={d}>
              <input
                type="checkbox"
                name="delivery"
                value={d}
                defaultChecked={shop?.delivery?.includes(d)}
              />
              {d}
            </label>
          ))}
        </div>
      </fieldset>
      <details className="kit-disclosure">
        <summary>Kitob yo‘nalishlari</summary>
        <div className={styles.controls}>
          {BOOK_CATEGORIES.map((g) => (
            <label key={g} className={styles.choice}>
              <input
                type="checkbox"
                name="genres"
                value={g}
                defaultChecked={shop?.genres?.includes(g)}
              />
              {g}
            </label>
          ))}
        </div>
      </details>
      <label>
        Do‘kon haqida
        <textarea
          name="description"
          rows={3}
          maxLength={400}
          placeholder="Do‘konning o‘ziga xos jihatlari"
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
  const [filtersOpen, showFilters] = useState(false);
  const [query, setQuery] = useState("");
  const [version, refresh] = useState(0);
  const [editing, edit] = useState(false);
  const [loading, wait] = useState(true);
  const [failed, fail] = useState(false);
  const [totals,setTotals] = useState<Record<string,number>>({});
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
        if (!owner && data?.length) {
          const counts=await supabase.rpc('kitto_shop_counts');
          if (live && counts.data) setTotals(Object.fromEntries(counts.data.map((row:{shop_id:string;total:number})=>[row.shop_id,row.total])));
        }
        if (owner && data?.length) {
          let books = supabase
            .from("books")
            .select(
              "id,title,author,cover_url,status,category,condition,swap_term",
            )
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
  const [filters, setFilters] = useState<Record<string, string>>({});
  const f = (key: string) => filters[key] || "";
  const update = (key: string, value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));
  const count = Object.values(filters).filter(Boolean).length;
  const matches = (text: string) =>
    norm(query)
      .split(" ")
      .every((w) => norm(text).includes(w));
  const list = shops.filter(
    (s) =>
      !blocked.includes(s.owner_id) &&
      matches([s.name, s.city, s.region].join(" ")) &&
      (!f("region") || s.region === f("region")) &&
      (!f("format") || s.format === f("format")) &&
      (!f("delivery") || s.delivery?.includes(f("delivery"))) &&
      (!f("genre") || s.genres?.includes(f("genre"))),
  );
  const books = stock.filter(
    (b) =>
      matches(b.title + " " + b.author) &&
      (!f("status") || states[b.status] === f("status")) &&
      (!f("genre") || normalizeBookCategory(b.category) === f("genre")) &&
      (!f("condition") ||
        formatBookCondition(b.condition) === f("condition")) &&
      (!f("min") || b.swap_term.priceUZS >= Number(f("min"))) &&
      (!f("max") || b.swap_term.priceUZS <= Number(f("max"))),
  );
  if (f("sort"))
    books.sort(
      (a, b) =>
        (a.swap_term.priceUZS - b.swap_term.priceUZS) *
        (f("sort") === "Avval arzonlari" ? 1 : -1),
    );
  const select = (key: string, label: string, values: readonly string[]) => (
    <label>
      {label}
      <select value={f(key)} onChange={(e) => update(key, e.target.value)}>
        <option value="">{key === "sort" ? "Eng yangi" : "Barchasi"}</option>
        {options(values)}
      </select>
    </label>
  );
  const search = (
    <div className={styles.toolbar}>
      <div className={styles.bar}>
        <label className={styles.search}>
          <Search size={19}/>
          <input type="search" aria-label="Qidirish"
            placeholder={owner ? "Kitob yoki muallif" : "Do‘kon yoki shahar"}
            value={query} onChange={e=>setQuery(e.target.value)}/>
        </label>
        <button type="button" aria-expanded={filtersOpen} aria-controls="shop-filters"
          onClick={()=>showFilters(!filtersOpen)}>
          <SlidersHorizontal size={17}/><span>Filtrlar</span>{count > 0 && <b>{count}</b>}
        </button>
      </div>
      <div id="shop-filters" hidden={!filtersOpen}>
        <div className={styles.controls}>
          {owner ? (
            <>
              {seller &&
                select("status", "E’lon holati", Object.values(states))}
              {select(
                "genre",
                "Janr",
                Array.from(
                  new Set(
                    stock
                      .map((b) => normalizeBookCategory(b.category))
                      .filter(Boolean),
                  ),
                ),
              )}
              {select(
                "condition",
                "Kitob holati",
                Array.from(
                  new Set(stock.map((b) => formatBookCondition(b.condition))),
                ),
              )}
              {select("sort", "Saralash", [
                "Avval arzonlari",
                "Avval qimmatlari",
              ])}
              {["min", "max"].map((k) => (
                <label key={k}>
                  {k === "min" ? "Eng kam narx" : "Eng yuqori narx"} (so‘m)
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    value={f(k)}
                    onChange={(e) =>
                      update(k, e.target.value.replace(/[^0-9]/g, ""))
                    }
                  />
                </label>
              ))}
            </>
          ) : (
            <>
              {select("region", "Viloyat", regions)}
              {select("format", "Do‘kon turi", formats)}
              {select("delivery", "Yetkazib berish", delivery)}
              {select("genre", "Yo‘nalish", BOOK_CATEGORIES)}
            </>
          )}
        </div>
      </div>
      {(count > 0 || query) && <div className={styles.results}>
        <span role="status">{owner ? books.length : list.length} ta natija</span>
        <button type="button" onClick={()=>{setFilters({});setQuery("")}}>Tozalash</button>
      </div>}
      {f("max") && Number(f("min")) > Number(f("max")) && (
        <p role="alert">Eng kam narx yuqori chegaradan oshmasin.</p>
      )}
    </div>
  );
  return (
    <>
      <Header />
      <main className={styles.main}>
        <div className="menu-title">
          <BackLink compact fallback={owner || seller ? "/shops" : "/catalog/sale"} />
          <h1>
          {seller
            ? "Sotuvchi kabineti"
            : id
              ? shop && !blocked.includes(id)
                ? shop.name
                : "Kitob do‘koni"
              : "Kitob do‘konlari"}
          </h1>
        </div>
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
            {list.length ? <div className={styles.directory}>
              {list.map(shop => (
                <Link className={styles.shop} key={shop.owner_id} href={url(shop.owner_id)}>
                  <span className={styles.sign}><Store size={29} strokeWidth={1.5}/></span>
                  <div className={styles.identity}>
                    <h2>{shop.name}</h2>
                    {(shop.city || shop.region) && <p><MapPin size={15}/>{Array.from(new Set([shop.region, shop.city].filter(Boolean))).join(' · ')}</p>}
                    {shop.hours && <p><Clock size={15}/>{shop.hours}</p>}
                    {!!shop.delivery?.length && <p><Truck size={15}/>{shop.delivery.join(' · ')}</p>}
                  </div>
                  <div className={styles.meta}>
                    {shop.format && <span>{shop.format}</span>}
                    {totals[shop.owner_id] !== undefined && <span><BookOpen size={15}/>{totals[shop.owner_id]} ta kitob</span>}
                  </div>
                  <ChevronRight size={19}/>
                </Link>
              ))}
            </div> : (
              <div className="kit-no-results" role="status">
                <Store aria-hidden/>
                <p>{query || count ? "Mos do‘kon topilmadi." : "Hozircha ochiq do‘kon yo‘q."}</p>
              </div>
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
          <div className="kit-no-results"><Store aria-hidden/><p>Do‘kon topilmadi yoki yashirilgan.</p></div>
        ) : (
          <>
            <section className={styles.profile}>
              {seller && (
                <h2>
                  {shop.name} · {shop.published ? "Ochiq" : "Yashirilgan"}
                </h2>
              )}
              <p><MapPin size={17}/>
                {[shop.region, shop.city, shop.format]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {shop.hours && <p><Clock size={17}/>{shop.hours}</p>}
              {!!shop.delivery?.length && <p><Truck size={17}/>{shop.delivery.join(" · ")}</p>}
              {!!shop.genres?.length && <p><Tags size={17}/>{shop.genres.join(" · ")}</p>}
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
                  <UserRound size={17}/>Sotuvchi profili<ChevronRight size={16}/>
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
              <div className="kit-no-results" role="status">
                <BookOpen aria-hidden/><p>{query || count ? "Kitob topilmadi." : "Hozircha kitob yo‘q."}</p>
              </div>
            )}
            <div className={styles.grid}>
              {books.map((b) => (
                <Link
                  key={b.id}
                  href={"/book/" + encodeURIComponent(b.id)}
                  className={styles.item}
                >
                  {b.cover_url ? (
                    <KittoImage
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
      <BottomNav />
    </>
  );
}
