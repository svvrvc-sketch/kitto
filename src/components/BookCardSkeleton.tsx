export function BookCardSkeleton() {
  return (
    <div aria-hidden="true" className="book-tile motion-safe:animate-pulse">
      <div />
      <div className="grid gap-3">
        <div className="h-4 w-4/5 rounded bg-[var(--wash)]" />
        <div className="h-3 w-1/2 rounded bg-[var(--wash)]" />
        <div className="h-3 w-3/4 rounded bg-[var(--wash)]" />
        <div className="mt-3 h-9 w-20 justify-self-end rounded-xl bg-[var(--wash)]" />
      </div>
    </div>
  );
}
export const BookGridSkeleton: React.FC<{ count?: number }> = ({ count = 8 }) => {
  return (
    <div role="status" aria-label="Kitoblar yuklanmoqda" className="feed-results grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
      {Array.from({ length: count }).map((_, index) => (
        <BookCardSkeleton key={index} />
      ))}
    </div>
  );
};
