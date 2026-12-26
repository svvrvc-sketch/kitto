import { canonicalIsbn } from "./reader";

type Entry = {
  coverUrl?: string;
  title: string;
  author: string;
  source: string;
};
type Volume = {
  imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  title?: string;
  authors?: string[];
  industryIdentifiers?: { identifier?: string }[];
};

async function request(url: string) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(3800),
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error("ISBN provider unavailable");
  return res.json();
}

async function openLibrary(code: string): Promise<Entry | null> {
  const key = "ISBN:" + code;
  const data = await request(
    "https://openlibrary.org/api/books?format=json&jscmd=data&bibkeys=" + key,
  );
  if (!data || typeof data !== "object" || Array.isArray(data) || data.error)
    throw new Error("Invalid Open Library response");
  const entry = data[key];
  if (!entry) return null;
  if (!entry.title?.trim()) throw new Error("Missing title");
  return {
    title: entry.title.trim(),
    author:
      entry.authors
        ?.map((a: { name: string }) => a.name)
        .filter(Boolean)
        .join(", ") || "",
    source: "Open Library",
    coverUrl: entry.cover?.large || entry.cover?.medium || entry.cover?.small,
  };
}

async function googleBooks(code: string): Promise<Entry | null> {
  const query = new URLSearchParams({
    q: "isbn:" + code,
    fields:
      "totalItems,items(volumeInfo(title,authors,industryIdentifiers,imageLinks))",
  });
  if (process.env.GOOGLE_BOOKS_API_KEY)
    query.set("key", process.env.GOOGLE_BOOKS_API_KEY);
  const data = await request(
    "https://www.googleapis.com/books/v1/volumes?" + query,
  );
  if (!Array.isArray(data?.items) && data?.totalItems !== 0)
    throw new Error("Invalid Google Books response");
  for (const item of data.items || []) {
    const info: Volume = item.volumeInfo || {};
    if (
      info.title?.trim() &&
      info.industryIdentifiers?.some(
        (id) => canonicalIsbn(id.identifier || "") === canonicalIsbn(code),
      )
    ) {
      return {
        title: info.title.trim(),
        author: info.authors?.join(", ") || "",
        source: "Google Books",
        coverUrl: (
          info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail
        )?.replace(/^http:/, "https:"),
      };
    }
  }
  return null;
}

export async function lookupIsbn(code: string) {
  const missing: string[] = [];
  for (const lookup of [openLibrary, googleBooks]) {
    try {
      const entry = await lookup(code);
      if (entry) return { status: 200, entry };
      missing.push(lookup === openLibrary ? "Open Library" : "Google Books");
    } catch {
      // Try the other catalog before reporting an upstream failure.
    }
  }
  return { status: missing.length === 2 ? 404 : 503, entry: null, missing };
}
