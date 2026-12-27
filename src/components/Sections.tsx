'use client';
import { exchangeDurations, type ExchangeDuration } from '@/lib/exchangeDuration';
import Link from 'next/link';
import {
  ShoppingCart,
  Gift,
  ArrowLeftRight,
  Clock,
  Search,
  BookOpen,
  Check,
} from 'lucide-react';
import { priced, priceLabel } from '@/lib/listings';
import type { ExchangeMode, SwapType, FeedFilterType } from '@/types/book';
import styles from './sections.module.css';

const sections = [
  ['sale', 'Sotib olish', 'Sotish', ShoppingCart],
  ['gift', 'Sovg‘aga olish', 'Hadya qilish', Gift],
  ['permanent', 'Almashish', 'Almashish', ArrowLeftRight],
  ['rent', 'Ijaraga olish', 'Ijaraga berish', Clock],
  ['temporary', 'Bepul mutolaa', 'Bepul o‘qishga berish', BookOpen],
] as const;

export function Sections({
  selected,
  choose,
}: {
  selected?: FeedFilterType;
  choose?: (type: FeedFilterType) => void;
}) {
  return (
    <nav className={styles.tiles} aria-label="Kitob bo‘limlari">
      {sections.map(([type, label, , Icon]) => {
        const content = (
          <>
            <span>
              <Icon size={21} />
            </span>
            {label}
            {selected === type && <Check className={styles.tick} size={16} />}
          </>
        );
        return choose ? (
          <button
            type="button"
            key={type}
            id={'filter-' + type}
            aria-pressed={selected === type}
            onClick={() => choose(selected === type ? 'all' : type)}
          >
            {content}
          </button>
        ) : (
          <Link key={type} href={'/catalog/' + type}>
            {content}
          </Link>
        );
      })}
      <Link href="/wanted">
        <span>
          <Search size={21} />
        </span>
        Izlanayotgan kitoblar
      </Link>
    </nav>
  );
}

export function Terms({
  type,
  select,
  price,
  setPrice, mode, setMode, duration, setDuration, wanted = false, toggleWanted,
}: {
  type: SwapType;
  wanted?: boolean;
  toggleWanted?: () => void;
  duration: ExchangeDuration;
  setDuration: (v: ExchangeDuration) => void;
  mode: ExchangeMode;
  setMode: (mode:ExchangeMode)=>void;
  select: (type: SwapType) => void;
  price: string;
  setPrice: (value: string) => void;
}) {
  return (
    <>
      <div className={styles.terms} data-switch={toggleWanted ? true : undefined}>
        {toggleWanted && (
          <button type="button" aria-pressed={wanted} onClick={toggleWanted}>
            <Search size={18} />
            Menga kerak
          </button>
        )}
        {sections.filter(([key]) => !wanted || key !== 'temporary').map(([key, requestLabel, label, Icon]) => (
          <button
            type="button"
            id={'swap-term-' + key + '-btn'}
            aria-pressed={type === key}
            key={key}
            onClick={() => select(key)}
          >
            <Icon size={18} />
            {wanted ? requestLabel : label}
          </button>
        ))}
      </div>
      {wanted && toggleWanted && <p className="text-sm" role="status">
        So‘rovingiz “Izlanayotgan kitoblar”da ko‘rinadi. Kitob taklif qilishga qaytish uchun “Menga kerak”ni yana bosing.
      </p>}
      {type==='permanent'  && <fieldset className="exchange-choice">
        <legend>Almashuv turi</legend>
        <div>
          <button type="button" aria-pressed={mode==='permanent'} onClick={()=>setMode('permanent')}>Doimiy</button>
          <button type="button" aria-pressed={mode==='temporary'} onClick={()=>setMode('temporary')}>Vaqtinchalik</button>
        </div>
        {mode === 'temporary' ? <>
          <p id="exchange-duration-label">Almashuv muddati</p>
          <div role="group" aria-labelledby="exchange-duration-label">
            {(Object.keys(exchangeDurations) as ExchangeDuration[]).map(value =>
              <button key={value} type="button" aria-pressed={duration===value} onClick={()=>setDuration(value)}>
                {exchangeDurations[value]}
              </button>
            )}
          </div>
          <p>Ikkala kitob {exchangeDurations[duration]}dan so‘ng qaytariladi.</p>
        </> : <p>Kitoblar yangi egalarida qoladi.</p>}
      </fieldset>}
      {priced(type) && (
        <div className={styles.price}>
          <label>
            {wanted ? (type==='rent'?'Kunlik byudjet (ixtiyoriy)':'Byudjet (ixtiyoriy)') : type === 'rent' ? 'Bir kunlik ijara narxi' : 'Sotuv narxi'} (so‘m)
            <input
              inputMode="numeric"
              placeholder={type === 'rent' ? '5 000' : '80 000'}
              value={price}
              required={!wanted}
              pattern="[1-9][0-9]{0,11}"
              title="Musbat butun son kiriting"
              onChange={(e) => setPrice(e.target.value.replace(/\s/g, ''))}
            />
          </label>
          <p>
            {priceLabel(type, Number(price)) || 'Narxni so‘mda kiriting.'}{' '}
            To‘lovni kitobxon bilan bevosita kelishasiz.
          </p>
        </div>
      )}
    </>
  );
}
