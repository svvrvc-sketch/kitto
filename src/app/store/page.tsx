import { BookFeed } from "@/components/BookFeed";
import { BOOK_CATEGORIES } from "@/lib/book-constants";

export default function StorePage({searchParams}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const genre = BOOK_CATEGORIES.find(name => name === searchParams.genre);
  return <BookFeed key={JSON.stringify(searchParams)} initialGenre={genre} />;
}
