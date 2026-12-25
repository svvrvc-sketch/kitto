'use client';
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
import type { SwapType, FeedFilterType } from '@/types/book';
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
          <Link key={type} href={'/catalog?section=' + type}>
            {content}
          </Link>
        );
      })}
      <Link href="/wishlist">
        <span>
          <Search size={21} />
        </span>
        Kerakli kitoblar
      </Link>
    </nav>
  );
}

export function Terms({
  type,
  select,
  price,
  setPrice,
}: {
  type: SwapType;
  select: (type: SwapType) => void;
  price: string;
  setPrice: (value: string) => void;
}) {
  return (
    <>
      <div className={styles.terms}>
        {sections.map(([key, , label, Icon]) => (
          <button
            type="button"
            id={'swap-term-' + key + '-btn'}
            aria-pressed={type === key}
            key={key}
            onClick={() => select(key)}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </div>
      {priced(type) && (
        <div className={styles.price}>
          <label>
            {type === 'rent' ? 'Bir kunlik ijara narxi' : 'Sotuv narxi'} (so‘m)
            <input
              inputMode="numeric"
              placeholder={type === 'rent' ? '5 000' : '80 000'}
              value={price}
              required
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
