"use client";
import { useEffect, useRef, useState } from "react";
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
    "#244e3d",
  ],
  [
    "Javondagi kitobga",
    "yangi o‘quvchi toping.",
    "Almashish",
    "/catalog/permanent",
    "exchange",
    "#164f50",
  ],
  [
    "Bir kitob bilan",
    "quvonch ulashing.",
    "Hadya qilish",
    "/add-book?section=gift",
    "shelf",
    "#394d36",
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
  const horizontal = useRef(false);
  const start = useRef<[number, number] | null>(null);
  const [{ index, previous }, setSlide] = useState({ index: 0, previous: -1 });

  const [keyboardFocus, setKeyboardFocus] = useState(false);

  useEffect(() => {
    if (keyboardFocus) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number;
    function schedule() {
      window.clearTimeout(timer);
      if (motion.matches || document.hidden) return;
      timer = window.setTimeout(() => {
        if (start.current) return schedule();
        setSlide({ index: (index + 1) % slides.length, previous: index });
      }, 5000);
    }
    schedule();
    document.addEventListener("visibilitychange", schedule);
    motion.addEventListener("change", schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, [index, keyboardFocus]);

  function go(next: number) {
    const target = (next + slides.length) % slides.length;
    if (target !== index) setSlide({ index: target, previous: index });
  }

  function endDrag(banner: HTMLElement) {
    horizontal.current = false;
    start.current = null;
    delete banner.dataset.dragging;
    banner.style.removeProperty("--drag");
  }

  return (
    <section
      aria-label="Kitto imkoniyatlari"
      className="market-banner"
      onFocus={(e) => setKeyboardFocus(e.target.matches(":focus-visible"))}
      onBlur={() => setKeyboardFocus(false)}
      onTouchStart={(e) => {
        endDrag(e.currentTarget);
        if (e.touches.length === 1)
          start.current = [e.touches[0].clientX, e.touches[0].clientY];
      }}
      onTouchMove={(e) => {
        if (!start.current) return;
        const dx = e.touches[0].clientX - start.current[0];
        const dy = e.touches[0].clientY - start.current[1];
        if (!horizontal.current) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
          if (Math.abs(dy) >= Math.abs(dx)) return endDrag(e.currentTarget);
          horizontal.current = true;
        }
        const width = e.currentTarget.clientWidth;
        e.currentTarget.dataset.dragging = "true";
        e.currentTarget.style.setProperty("--drag", Math.max(-width, Math.min(width, dx)) + "px");
      }}
      onTouchCancel={(e) => endDrag(e.currentTarget)}
      onTouchEnd={(e) => {
        if (!start.current) return;
        const dx = e.changedTouches[0].clientX - start.current[0];
        const dy = e.changedTouches[0].clientY - start.current[1];
        const swipe = horizontal.current || Math.abs(dx) > Math.abs(dy) * 1.5;
        endDrag(e.currentTarget);
        if (swipe && Math.abs(dx) >= 36)
          go(index - Math.sign(dx));
        else setSlide({ index, previous: -1 });
      }}
    >
      <button aria-label="Oldingi banner" onClick={() => go(index - 1)}>
        <ChevronLeft />
      </button>
      <div className="banner-window" aria-live="polite">
        {slides.map(([title, subtitle, label, href, art, backgroundColor], i) => {
          const active = i === index;
          // Keep the next and previous slides on opposite sides, even at wraparound.
          const offset = ((i - index + slides.length + 1) % slides.length) - 1;
          return (
            <div
              key={art}
              className="banner-slide"
              aria-hidden={!active}
              data-moving={active || i === previous || previous === -1}
              style={{
                backgroundColor,
                transform: `translate3d(calc(${offset * 100}% + var(--drag, 0px)),0,0)`,
              }}
            >
              <div>
                <h1>
                  {title}
                  <br />
                  {subtitle}
                </h1>
                <Link
                  className="banner-link"
                  id={active ? "landing-hero-catalog-btn" : undefined}
                  tabIndex={active ? 0 : -1}
                  href={href}
                >
                  {label}
                </Link>
              </div>
              <Image
                src={"/" + art + ".svg"}
                width={600}
                height={470}
                alt=""
                draggable={false}
                priority={i === 0}
                loading="eager"
              />
            </div>
          );
        })}
      </div>
      <button aria-label="Keyingi banner" onClick={() => go(index + 1)}>
        <ChevronRight />
      </button>
      <div className="market-dots">
        {slides.map(([name], i) => (
          <button
            key={name}
            aria-label={name}
            aria-pressed={index === i}
            onClick={() => go(i)}
          />
        ))}
      </div>
    </section>
  );
}
