import { BookFeed } from "@/components/BookFeed";
import { CatalogDirectory } from "@/components/CatalogDirectory";
import { MarketHeader } from "@/components/Market";
import { BottomNav } from "@/components/BottomNav";
import { Footer } from "@/components/Footer";
import { BOOK_CATEGORIES } from "@/lib/book-constants";

export default function CatalogPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const genre = BOOK_CATEGORIES.find((name) => name === searchParams.genre);
  if (
    genre ||
    searchParams.all === "1" ||
    searchParams.q ||
    searchParams.book ||
    searchParams.section
  ) {
    return <BookFeed key={JSON.stringify(searchParams)} initialGenre={genre} />;
  }
  return (
    <div className="min-h-screen flex flex-col">
      <MarketHeader directory />
      <main className="directory-page">
        <h1>Katalog</h1>
        <CatalogDirectory />
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
