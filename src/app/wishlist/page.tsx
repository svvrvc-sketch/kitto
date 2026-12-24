import { BookFeed } from '@/components/BookFeed';

export const metadata = { title: 'Istaklar' };

export default function WishlistPage() {
  return <BookFeed saved />;
}
