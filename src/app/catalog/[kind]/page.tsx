import { notFound } from "next/navigation";
import { listingType } from "@/lib/listings";
import { BOOK_CATEGORIES } from "@/lib/book-constants";
import { BookFeed } from "@/components/BookFeed";

export default function SectionPage({ params, searchParams }: { params: { kind: string }; searchParams: {genre?:string} }) {
  const kind = listingType(params.kind);
  if (!kind) notFound();
  const genre = BOOK_CATEGORIES.find(name=>name===searchParams.genre);
  return <BookFeed key={kind+genre} initialGenre={genre} kind={kind} />;
}
