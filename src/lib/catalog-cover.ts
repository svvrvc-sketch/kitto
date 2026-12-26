export function isCatalogCover(url?: string) {
  return (
    !!url &&
    /^https:\/\/(covers\.openlibrary\.org\/b\/(id|isbn)\/|books\.google\.com\/books\/content\?)/.test(
      url,
    )
  );
}
