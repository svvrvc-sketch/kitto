'use client';
import { useState, useEffect } from 'react';
interface Prompt extends Event {
  prompt: () => Promise<void>;
}
export function Install() {
  const [install, set] = useState<Prompt>();
  const [standalone, hide] = useState(false);
  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production')
      navigator.serviceWorker.register('/sw.js').catch(console.warn);
    const capture = (e: Event) => {
      e.preventDefault();
      set(e as Prompt);
    };
    const installed = () => hide(true);
    if (matchMedia('(display-mode: standalone)').matches) installed();
    window.addEventListener('beforeinstallprompt', capture);
    window.addEventListener('appinstalled', installed);
    return () => {
      window.removeEventListener('beforeinstallprompt', capture);
      window.removeEventListener('appinstalled', installed);
    };
  }, []);
  if (standalone) return null;
  return install ? (
    <button
      onClick={() => {
        void install.prompt();
        set(undefined);
      }}
    >
      Kitto’ni o‘rnatish
    </button>
  ) : (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer">Kitto’ni telefonga o‘rnatish</summary>
      Safari’da Ulashish, Chrome’da menyuni oching va «Bosh ekranga qo‘shish»ni
      tanlang.
    </details>
  );
}
