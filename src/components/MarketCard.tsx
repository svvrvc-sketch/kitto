import Link from 'next/link';
import { BookOpen, Bookmark } from 'lucide-react';
import { durationText } from '@/lib/exchangeDuration';
import { KittoImage } from './KittoImage';
import { priceLabel, listingNames } from '@/lib/listings';
import type { Book } from '@/types/book';

export function MarketCard({book: b, href, saved, onSave}: {
  book: Book;
  href: string;
  saved: boolean;
  onSave: (id: string) => void;
}) {
  const type =
    b.swapTerm?.type || (b.type === "gift" ? "gift" : "permanent");
  return (
    <article>
      <Link href={href}>
        <div className="market-cover">
          {b.coverUrl ? (
            <KittoImage sizes="(max-width: 639px) 46vw, (max-width: 1080px) 30vw, 270px" src={b.coverUrl} alt="" loading="lazy" />
          ) : (
            <BookOpen size={36} />
          )}
        </div>
        <strong>
          {priceLabel(type, b.swapTerm?.priceUZS) ||
            (b.swapTerm?.exchangeMode==='temporary'?'Almashuv · ' + durationText(b.swapTerm.durationPreset):listingNames[type])}
        </strong>
        <h3 title={b.title}>{b.title}</h3>
        <p title={b.author}>{b.author}</p>
        <span>Ko‘rish</span>
      </Link>
      <button
        type="button"
        aria-label={b.title + (saved ? " — saqlanganlardan chiqarish" : " — saqlash")}
        aria-pressed={saved}
        onClick={() => onSave(b.id)}
      >
        <Bookmark strokeWidth={1.55}
          size={19}
          fill={saved ? "currentColor" : "none"}
        />
      </button>
    </article>
  );
}
