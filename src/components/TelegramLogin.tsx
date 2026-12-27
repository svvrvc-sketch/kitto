'use client';

import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const headers = { 'Content-Type': 'application/json', 'X-Kitto-Login': '1' };

export function TelegramLogin({
  disabled = false,
  onSuccess,
}: {
  disabled?: boolean;
  onSuccess?: () => void;
}) {
  const [link, setLink] = useState('');
  const [retry, setRetry] = useState(0);
  const [symbols, setSymbols] = useState('');
  const [challenge, setChallenge] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [mini, setMini] = useState<boolean | null>(null);
  useEffect(() => {
    setMini(Boolean(window.Telegram?.WebApp?.initData));
  }, []);

  useEffect(() => {
    if (mini !== false) return;
    const controller = new AbortController();
    setError('');
    setLink('');
    fetch('/api/auth/send-telegram-code?mode=browser', {
      method: 'POST',
      headers,
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (response.ok && data.link && data.challenge) {
          setLink(data.link);
          setChallenge(data.challenge);
          setSymbols(data.symbols);
        } else setError(data.error || 'Botga ulanish imkoni bo‘lmadi.');
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError('Tarmoqni tekshirib, qayta urining.');
      });
    return () => controller.abort();
  }, [retry, mini]);

  async function continueInTelegram() {
    const app = window.Telegram?.WebApp;
    if (!app?.initData || disabled || busy) return;
    setBusy(true);
    setError('');
    try {
      for (let attempt = 0; attempt < 12; attempt++) {
        const response = await fetch('/api/auth/mini-app', {
          method: 'POST',
          headers,
          body: JSON.stringify({ initData: app.initData, poll: attempt > 0 }),
        });
        const data = await response.json();
        if (!response.ok) {
          setError(data.error || 'Kirishni qayta sinab ko‘ring.');
          return;
        }
        if (data.token_hash) {
          const result = await supabase.auth.verifyOtp({
            token_hash: data.token_hash,
            type: 'email',
          });
          if (result.error || !result.data.session)
            throw Error('Session unavailable');
          onSuccess?.();
          return;
        }
        if (!data.contactRequired) throw Error('Contact unavailable');
        if (!attempt) {
          if (!app.requestContact || app.isVersionAtLeast?.('6.9') === false) {
            setError('Kontakt ulashish uchun Telegramni yangilang.');
            return;
          }
          const shared = await new Promise<boolean>((resolve) =>
            app.requestContact!(resolve),
          );
          if (!shared) {
            setError('Raqam ulashilmadi. Kirish uchun ruxsat bering.');
            return;
          }
        }
        await new Promise((resolve) => setTimeout(resolve, 750));
      }
      setError('Kontakt hali tasdiqlanmadi. Qayta urining.');
    } catch {
      setError('Ulanishda xatolik. Qayta urining.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!waiting || !challenge || disabled) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let checking = false;
    const started = Date.now();
    const fail = (message: string) => {
      setWaiting(false);
      setLink('');
      setError(message);
    };
    const check = async () => {
      if (checking || controller.signal.aborted) return;
      clearTimeout(timer);
      if (Date.now() - started > 300000) return fail('So‘rov muddati tugadi.');
      checking = true;
      try {
        const response = await fetch('/api/auth/browser-login', {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({ challenge }),
        });
        if (response.status === 202) {
          timer = setTimeout(check, document.hidden ? 6000 : 2500);
          return;
        }
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok || !data.token_hash)
          return fail(data.error || 'Kirishni qayta boshlang.');
        const result = await supabase.auth.verifyOtp({
          token_hash: data.token_hash,
          type: 'email',
        });
        if (result.error || !result.data.session)
          return fail('Kirishni yakunlab bo‘lmadi.');
        setWaiting(false);
        onSuccess?.();
      } catch {
        if (!controller.signal.aborted)
          fail('Ulanishda xatolik. Qayta urining.');
      } finally {
        checking = false;
      }
    };
    const resume = () => {
      if (!document.hidden) void check();
    };
    timer = setTimeout(check, 1500);
    document.addEventListener('visibilitychange', resume);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [waiting, challenge, disabled, onSuccess]);

  if (mini === null) return <p role="status">Yuklanmoqda…</p>;
  if (mini)
    return (
      <div className="space-y-3">
        <p className="text-sm text-stone-600 dark:text-stone-300">
          Birinchi kirishda telefon raqamingizni Kitto botiga ulashishga ruxsat
          bering.
        </p>
        <button
          type="button"
          onClick={continueInTelegram}
          disabled={disabled || busy}
          className="w-full min-h-11 bg-teal-700 text-white text-sm font-semibold rounded-xl disabled:opacity-50"
        >
          {busy ? 'Tasdiqlanmoqda…' : 'Davom etish'}
        </button>
        {error && (
          <div role="alert" className="text-sm">
            <p>{error}</p>
            <button
              type="button"
              className="underline mt-2"
              onClick={() => {
                setError('');
                setMini(false);
              }}
            >
              Bot orqali tasdiqlash
            </button>
          </div>
        )}
      </div>
    );

  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-600 dark:text-stone-300">
        {waiting
          ? 'Botda belgilar mosligini tekshiring va kirishni tasdiqlang. So‘ng shu oynaga qayting.'
          : 'Telegramda «Start»ni bosing. Birinchi kirishda telefon raqamingizni botga ulashing.'}
      </p>
      {link ? (
        <>
          <div className="rounded-xl border py-2 text-center">
            <span className="text-xs">Botdagi belgilar bilan solishtiring</span>
            <div className="text-xl mt-1">{symbols}</div>
          </div>
          <a
            href={disabled ? undefined : link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              if (!disabled) setWaiting(true);
            }}
            aria-disabled={disabled}
            className="flex items-center justify-center gap-2 rounded-xl bg-teal-700 text-white text-sm font-semibold min-h-11 aria-disabled:opacity-50"
          >
            <Send size={17} /> {waiting ? 'Botni qayta ochish' : 'Davom etish'}
          </a>
          {waiting && (
            <p role="status" className="text-sm">
              Tasdiq kutilmoqda…
            </p>
          )}
        </>
      ) : error ? (
        <button
          type="button"
          onClick={() => setRetry((n) => n + 1)}
          className="underline"
        >
          Qayta urinish
        </button>
      ) : (
        <p role="status">Botga ulanmoqda…</p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
