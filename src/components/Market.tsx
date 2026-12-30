"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, LayoutGrid, X, Library, Search } from "lucide-react";
import { sections } from "./Sections";
import { BOOK_CATEGORIES } from "@/lib/book-constants";
import styles from "./catalogMenu.module.css";
import { SUPPORT_TELEGRAM } from "@/lib/support";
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
  [
    "Bu yerda sizning",
    "reklamangiz bo‘lishi mumkin\u00a0edi.",
    "Bog‘lanish",
    `https://t.me/${SUPPORT_TELEGRAM}`,
    "advertise",
    "#214c49",
  ],
];
const menuItems = [
  ["/catalog?all=1", "Barcha kitoblar", Library],
  ...sections.map(([kind,label,,Icon])=>[`/catalog/${kind}`,label,Icon] as const),
  ["/wanted","Izlanayotgan kitoblar",Search],
] as const;
const groups = [
  ["Adabiyot",[0,1,9,7]],
  ["Bilim va rivojlanish",[2,3,4,6]],
  ["Fan va tillar",[5,8,10,11]],
] as const;

export function CatalogMenu({current}: {current: boolean}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const [open, toggle] = useState(false);
  const [index, select] = useState(0);
  const [href,title] = menuItems[index];
  useEffect(()=>{
    if (!open) return;
    const close = () => toggle(false);
    const outside = (e:Event) => {
      if (e.target instanceof Node && !trigger.current?.contains(e.target) && !menu.current?.contains(e.target)) close();
    };
    const escape = (e:KeyboardEvent) => {
      if (e.key==='Escape') {close();trigger.current?.focus({preventScroll:true});}
    };
    const mobile = matchMedia('(max-width:639px)');
    mobile.addEventListener('change',close);
    document.addEventListener('keydown',escape);
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    window.addEventListener('popstate',close);
    return ()=>{
      mobile.removeEventListener('change',close);
      document.removeEventListener('keydown',escape);
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener('focusin',outside);
      window.removeEventListener('popstate',close);
    };
  },[open]);
  return <>
    <button ref={trigger} aria-current={current ? "page" : undefined} className="market-menu" aria-expanded={open} aria-controls="kit-directory"
      aria-haspopup="dialog" onClick={()=>{select(0);toggle(!open)}}>
      {open ? <X size={18}/> : <LayoutGrid size={18}/>} Katalog
    </button>
    <dialog ref={menu} id="kit-directory" open={open} className={styles.panel} aria-label="Katalog"
      onClick={e=>{if ((e.target as Element).closest('a')) toggle(false)}}>
      {open && <div className={styles.inner}>
        <nav className={styles.side} aria-label="Kitob bo‘limlari">
          <Link href="/catalog"><LayoutGrid size={20}/>Kitoblar katalogi<ChevronRight size={15}/></Link>
          {menuItems.map(([url,label,Icon],i)=>(
            <Link key={url} href={url} onMouseEnter={()=>select(i)} onFocus={()=>select(i)}
              data-selected={i===index}>
              <Icon size={20}/>{label}<ChevronRight size={15}/>
            </Link>
          ))}
        </nav>
        <section className={styles.content}>
          <Link className={styles.title} href={href}>{title}<ChevronRight size={19}/></Link>
          {href==='/wanted' ?
            <div className={styles.shortcuts}>
              <Link href={href}>E’lonlarni ko‘rish</Link>
              <Link href="/wanted/new">E’lon berish</Link>
            </div> :
            <nav aria-label="Kitob janrlari" className={styles.columns}>
              {groups.map(([heading,ids])=><div key={heading}>
                <h3>{heading}</h3>
                {ids.map(id=><Link key={id} href={(index ? href : '/catalog')+'?genre='+encodeURIComponent(BOOK_CATEGORIES[id])}>
                  {BOOK_CATEGORIES[id]}
                </Link>)}
              </div>)}
            </nav>}
        </section>
      </div>}
    </dialog>
  </>;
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
          const adjacent = previous === -1 || Math.abs(index - previous) === 1 ||
            Math.abs(index - previous) === slides.length - 1;
          return (
            <div
              key={art}
              className="banner-slide" data-art={art}
              aria-hidden={!active}
              data-moving={adjacent && (active || i === previous || previous === -1)}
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
                  {...(art === "advertise" ? {target:"_blank", rel:"noopener noreferrer"} : {})}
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
