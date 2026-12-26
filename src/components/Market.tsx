"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Grid2X2,
  Heart,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User,
} from "lucide-react";
import { CatalogDirectory } from "./CatalogDirectory";
import { Logo } from "./Logo";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { BOOK_CATEGORIES } from "@/lib/book-constants";

const slides = [
  [
    "Kitob toping.",
    "O‘qing va ulashing.",
    "Katalogga o‘tish",
    "/catalog",
    "mutolaa",
  ],
  [
    "Javondagi kitobga",
    "yangi o‘quvchi toping.",
    "Almashish",
    "/catalog/permanent",
    "exchange",
  ],
  [
    "Bir kitob bilan",
    "quvonch ulashing.",
    "Hadya qilish",
    "/add-book?section=gift",
    "shelf",
  ],
];
export function MarketHeader({ directory = false }: { directory?: boolean }) {
  const menu = useRef<HTMLDialogElement>(null);
  const [menuOpen,setMenuOpen]=useState(false);
  const [expanded, setExpanded] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const { user, openAuthModal } = useAuth();
  return (
    <header className="market-head">
      <div className="market-tools">
        <div>
          <Link href="/how-it-works">Qo‘llanma</Link>
          <Link href="/safety">Xavfsizlik</Link>
          <Link href="/faq">Savol-javob</Link>
          {user && (
            <>
              <Link href="/messages">Suhbatlar</Link>
              <Link href="/activity">Faoliyatim</Link>
            </>
          )}
          <Link href="/add-book">Kitob joylash</Link>
        </div>
      </div>
      <div className="market-row">
        <Link href="/" aria-label="Kitto">
          <Logo showTagline={false} />
        </Link>
        {!directory && (
          <>
            <button
              className="market-menu"
              aria-haspopup="dialog"
              onClick={() => { setMenuOpen(true); menu.current?.showModal(); }}
            >
              <Grid2X2 size={18} />
              Katalog
            </button>
            <dialog
              className="directory-menu"
              ref={menu}
              onClose={()=>setMenuOpen(false)}
              aria-label="Katalog"
              onClick={(e) => {
                if (e.target === e.currentTarget) menu.current?.close();
              }}
            >
              <div>
                <button
                  aria-label="Katalogni yopish"
                  onClick={() => menu.current?.close()}
                >
                  ×
                </button>
                {menuOpen && <CatalogDirectory />}
              </div>
            </dialog>
          </>
        )}
        <form action="/catalog" role="search">
          <input
            type="search"
            name="q"
            maxLength={100}
            aria-label="Kitob qidirish"
            placeholder="Kitob, muallif yoki janr"
            required
          />
          <button aria-label="Qidirish">
            <Search size={19} />
          </button>
        </form>
        {user ? (
          <Link className="market-user" href="/cabinet">
            <User size={19} />
            Kabinet
          </Link>
        ) : (
          <button onClick={() => openAuthModal("Kitto hisobingizga kiring")}>
            <User size={19} />
            Kirish
          </button>
        )}
        <Link className="market-heart" href="/wishlist" aria-label="Istaklar">
          <Heart size={20} />
          <span>Istaklar</span>
        </Link>
        <Link className="market-cart" href="/cart">
          <ShoppingBag size={19} />
          Savat
        </Link>
        <button
          onClick={toggleTheme}
          aria-label={isDark ? "Yorug‘ rejim" : "Qorong‘i rejim"}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
      {!directory && (
        <nav aria-label="Janrlar" data-expanded={expanded}>
          {BOOK_CATEGORIES.slice(0, -1).map((name) => (
            <Link
              key={name}
              href={"/catalog?genre=" + encodeURIComponent(name)}
            >
              {name}
            </Link>
          ))}
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Yopish" : "Yana"} <ChevronRight size={15} />
          </button>
        </nav>
      )}
    </header>
  );
}

export function MarketBanner() {
  const start = useRef<[number, number] | null>(null);
  const [index, set] = useState(0);
  const [title, subtitle, label, href, art] = slides[index];
  return (
    <section
      aria-label="Kitto imkoniyatlari"
      className="market-banner"
      onTouchStart={(e) => {
        start.current =
          e.touches.length === 1
            ? [e.touches[0].clientX, e.touches[0].clientY]
            : null;
      }}
      onTouchEnd={(e) => {
        if (!start.current) return;
        const dx = e.changedTouches[0].clientX - start.current[0];
        const dy = e.changedTouches[0].clientY - start.current[1];
        start.current = null;
        if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5))
          set((index + slides.length + Math.sign(-dx)) % slides.length);
      }}
    >
      <button
        aria-label="Oldingi banner"
        onClick={() => set((index + slides.length - 1) % slides.length)}
      >
        <ChevronLeft />
      </button>
      <div aria-live="polite">
        <h1>
          {title}
          <br />
          {subtitle}
        </h1>
        <Link id="landing-hero-catalog-btn" href={href}>
          {label}
        </Link>
      </div>
      <Image
        src={"/" + art + ".svg"}
        width={600}
        height={470}
        alt=""
        priority
      />
      <button
        aria-label="Keyingi banner"
        onClick={() => set((index + 1) % slides.length)}
      >
        <ChevronRight />
      </button>
      <div className="market-dots">
        {slides.map(([name], i) => (
          <button
            key={name}
            aria-label={name}
            aria-pressed={index === i}
            onClick={() => set(i)}
          />
        ))}
      </div>
    </section>
  );
}
