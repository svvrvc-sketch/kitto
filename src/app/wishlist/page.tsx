import { BookFeed } from '@/components/BookFeed';

export const metadata = { title: 'Saqlanganlar' };

export default function WishlistPage() {
  return <BookFeed saved />;
}
