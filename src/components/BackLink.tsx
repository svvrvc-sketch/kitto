"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

type NavigationHistory = {
  currentEntry: { index: number } | null;
  entries(): { url: string | null }[];
};

export function BackLink({ fallback = "/store", compact = false }: { fallback?: string; compact?: boolean }) {
  const router = useRouter();
  return (
    <Link
      href={fallback}
      replace
      aria-label="Orqaga"
      title="Orqaga"
      className={compact ? "menu-back compact" : "menu-back"}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        // Only traverse a known Kitto entry. Direct links use the parent menu.
        const nav = (window as Window & { navigation?: NavigationHistory }).navigation;
        const previous = nav?.entries()[(nav.currentEntry?.index ?? 0) - 1]?.url;
        if (!previous || previous === location.href) return;
        const url = new URL(previous);
        if (url.origin !== location.origin || url.pathname.startsWith("/auth/")) return;
        event.preventDefault();
        router.back();
      }}
    >
      <ArrowLeft size={19} aria-hidden />
      {!compact && "Orqaga"}
    </Link>
  );
}
