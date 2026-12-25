import { notFound } from "next/navigation";
import { listingType } from "@/lib/listings";
import { BookFeed } from "@/components/BookFeed";

export default function SectionPage({ params }: { params: { kind: string } }) {
  const kind = listingType(params.kind);
  if (!kind) notFound();
  return <BookFeed key={kind} kind={kind} />;
}
