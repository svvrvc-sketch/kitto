"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

const storage = (process.env.NEXT_PUBLIC_SUPABASE_URL || "")
  .trim()
  .replace(/^\[/, "")
  .replace(/\]\(.*$/, "")
  .replace(/["']/g, "")
  .replace(/\/$/, "");

// Only our public uploads go through the optimizer. Keep previews, QR codes
// and external avatars on their original URLs without a server-side fetch.
export function KittoImage({
  src,
  alt,
  width = 480,
  height = 640,
  onError,
  avatarFallback,
  ...props
}: Omit<ImageProps, "src" | "alt"> & {
  src?: string | null;
  alt?: string | null;
  avatarFallback?: string;
}) {
  const [failed, setFailed] = useState("");
  const [unavailable, setUnavailable] = useState('');
  if (avatarFallback && (!src || src === unavailable)) {
    return <span role="img" aria-label={avatarFallback} className={props.className}
      style={{display:'inline-grid',placeItems:'center',background:'var(--wash)',color:'var(--accent)'}}>
      {avatarFallback.trim().charAt(0).toUpperCase() || 'K'}
    </span>;
  }
  if (!src) return null;
  const optimize =
    storage.startsWith("https://") &&
    src.startsWith(storage + "/storage/v1/object/public/covers/") &&
    !/[?#]/.test(src) &&
    failed !== src;
  return (
    <Image
      {...props}
      alt={alt ?? ""}
      src={src}
      width={width}
      height={height}
      unoptimized={!optimize}
      onError={(event) => {
        if (optimize) setFailed(src);
        else { if (avatarFallback) setUnavailable(src); onError?.(event); }
      }}
    />
  );
}
