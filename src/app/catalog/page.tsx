import { redirect } from "next/navigation";

export default function OldCatalog({searchParams}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (value && key !== "all") {
      for (const item of [value].flat()) params.append(key, item);
    }
  }
  redirect(params.size ? `/store?${params}` : '/store');
}
