'use client';
import { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export function useBlocks() {
  const { user } = useAuth();
  const [ids, set] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    const refresh = async () => {
      if (!user?.id || !isSupabaseConfigured) {
        set([]);
        return;
      }
      const { data, error } = await supabase.rpc('kitto_blocked');
      if (live && !error) set(data || []);
    };
    void refresh();
    window.addEventListener('blocks-changed', refresh);
    return () => {
      live = false;
      window.removeEventListener('blocks-changed', refresh);
    };
  }, [user?.id]);
  return ids;
}
export function Review({
  exchange,
  target,
}: {
  exchange: string;
  target: string;
}) {
  const { showToast } = useToast();
  const [sent, set] = useState(false);
  if (sent) return <p>Baholandi</p>;
  return (
    <details className="reader">
      <summary>Baholash</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const { error } = await supabase
            .from('reader_reviews')
            .insert({
              target,
              exchange_id: exchange,
              stars: Number(f.get('stars')),
              body: f.get('body'),
            });
          if (error && error.code !== '23505')
            return showToast('Baho saqlanmadi', 'error');
          set(true);
          showToast(error ? 'Avval baholagansiz' : 'Baho saqlandi', 'info');
        }}
      >
        <label className="reader-line">
          Baho
          <select name="stars">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <textarea
          name="body"
          aria-label="Izoh"
          maxLength={500}
          placeholder="Izoh"
          className="w-full bg-transparent p-2 border"
        />
        <button>Saqlash</button>
      </form>
    </details>
  );
}
export function Trust({ target }: { target: string }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [verified, verify] = useState(false),
    [blocked, block] = useState(false);
  const canReview = Boolean(user?.id && user.provider !== "guest");
  const [reviews, set] = useState<{ stars: number; body: string }[]>([]);
  const [error, fail] = useState(false);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    Promise.all([
      supabase.rpc('kitto_verified', { account: target }),
      canReview ? supabase
        .from('reader_reviews')
        .select('stars,body')
        .eq('target', target)
        .order('created_at', { ascending: false }) : null,
      canReview
        ? supabase.from('reader_blocks').select('target').eq('target', target)
        : null,
    ]).then(([v, r, b]) => {
      if (!active) return;
      verify(!!v.data);
      set(r?.data || []);
      block(!!b?.data?.length);
      fail(!!(v.error || r?.error || b?.error));
    });
    return () => {
      active = false;
    };
  }, [target, user?.id, canReview]);
  if (!isSupabaseConfigured) return null;
  return (
    <details className="reader">
      <summary>
        {verified ? 'Telegram orqali tasdiqlangan · ' : ''}
        {canReview && reviews.length
          ? (reviews.reduce((n, r) => n + r.stars, 0) / reviews.length).toFixed(
              1,
            ) +
            ' / 5 · ' +
            reviews.length +
            ' baho'
          : 'Baholar va xavfsizlik'}
      </summary>
      {!canReview ? <p>Baholarni ko‘rish uchun tizimga kiring.</p> : error ? (
        <p>Ma’lumot yuklanmadi.</p>
      ) : (
        !reviews.length && <p>Hozircha baholar yo‘q.</p>
      )}
      {canReview && reviews.map((r, i) => (
        <p key={i}>
          {r.stars} / 5 · {r.body}
        </p>
      ))}
      {user && user.id !== target && (
        <>
          <button
            type="button"
            onClick={async () => {
              const result = blocked
                ? await supabase
                    .from('reader_blocks')
                    .delete()
                    .eq('target', target)
                : await supabase.from('reader_blocks').insert({ target });
              if (result.error)
                return showToast('O‘zgarish saqlanmadi', 'error');
              block(!blocked);
              window.dispatchEvent(new Event('blocks-changed'));
              showToast(blocked ? 'Blokdan chiqarildi' : 'Bloklandi', 'info');
            }}
          >
            {blocked ? 'Blokdan chiqarish' : 'Bloklash'}
          </button>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const reason = String(new FormData(form).get('reason')).trim();
              if (reason.length < 3)
                return showToast('Sababini yozing', 'error');
              const { error } = await supabase
                .from('reader_reports')
                .insert({ target, reason });
              if (error)
                return showToast(
                  error.code === '23505'
                    ? 'Avval murojaat qilgansiz'
                    : 'Yuborilmadi',
                  'error',
                );
              form.reset();
              showToast('Shikoyat qabul qilindi', 'success');
            }}
            className="reader-line"
          >
            <input
              name="reason"
              required
              minLength={3}
              maxLength={500}
              aria-label="Shikoyat sababi"
              placeholder="Shikoyat sababi"
            />
            <button>Shikoyat qilish</button>
          </form>
        </>
      )}
    </details>
  );
}
