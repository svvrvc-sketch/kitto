import { NextResponse } from "next/server";
import { isbnCode } from "@/lib/reader";
import { lookupIsbn } from "@/lib/isbn-lookup";

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("code") || "";
  const code = raw.length <= 32 && isbnCode(raw);
  if (!code)
    return NextResponse.json({ error: "invalid_isbn" }, { status: 400 });
  const { entry, status, missing } = await lookupIsbn(code);
  return NextResponse.json(
    entry || { missing, error: status === 404 ? "not_found" : "unavailable" },
    {
      status,
      headers: {
        "Cache-Control": entry
          ? "public, s-maxage=86400, stale-while-revalidate=604800"
          : "no-store",
      },
    },
  );
}
