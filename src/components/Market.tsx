"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Grid2X2 } from "lucide-react";
import { CatalogDirectory } from "./CatalogDirectory";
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
export function CatalogMenu() {
  const menu = useRef<HTMLDialogElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <>
      {" "}
      <button
        className="market-menu"
        aria-haspopup="dialog"
        onClick={() => {
          setMenuOpen(true);
          menu.current?.showModal();
        }}
      >
        <Grid2X2 size={18} />
        Katalog
      </button>
      <dialog
        className="directory-menu"
        ref={menu}
        onClose={() => setMenuOpen(false)}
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
