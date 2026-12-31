import { BookFeed } from '@/components/BookFeed';

export const metadata = { title: 'Mening javonim' };

export default function WishlistPage({searchParams}: {searchParams: {tab?: string}}) {
  return <BookFeed saved shelfTab={searchParams.tab} />;
}
