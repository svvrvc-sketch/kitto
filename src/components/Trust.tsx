'use client';
import { Ban, Copy, Ellipsis, Flag, Share2, Star, X, ArrowLeft } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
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
export async function shareProfile(target: string, native: boolean, showToast: ReturnType<typeof useToast>["showToast"]) {
    const url = location.origin + '/user/' + encodeURIComponent(target);
    try {
      if (native && navigator.share) await navigator.share({url,title:'Kitto'});
      else {
        await navigator.clipboard.writeText(url);
        showToast('Havola nusxalandi','success');
      }
      return true;
    } catch (e) {
      if (!(e instanceof Error && e.name==='AbortError')) showToast('Havolani ulashib bo‘lmadi','error');
    }
}

export function Trust({ target, summary = false, actionLabel, hasShareButton = false }: { target: string; summary?: boolean; actionLabel?: string; hasShareButton?: boolean }) {
  const [nativeShare, setNativeShare] = useState(false);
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
      canReview && !summary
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
  }, [target, user?.id, canReview, summary]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [view, switchView] = useState<'menu'|'reviews'|'block'|'report'>('menu');
  const [busy, setBusy] = useState(false);
  const [category, choose] = useState('');
  const blockLabel = blocked ? 'Blokdan chiqarish' : 'Bloklash';
  const title = {menu:'Profil menyusi',reviews:'Baholar va sharhlar',report:'Shikoyat qilish',block:blockLabel}[view];
  const close = () => dialog.current?.close();
  const share = async (native: boolean) => {
    if (await shareProfile(target, native, showToast)) close();
  };
  const submit = async (reason?:string) => {
    if (busy || !canReview || target===user?.id) return;
    setBusy(true);
    try {
      const result = reason
        ? await supabase.from('reader_reports').insert({target,reason})
        : blocked
          ? await supabase.from('reader_blocks').delete().eq('target',target)
          : await supabase.from('reader_blocks').insert({target});
      if (result.error) {
        showToast(reason && result.error.code==='23505' ? 'Avval murojaat qilgansiz' : 'O‘zgarish saqlanmadi','error');
        return;
      }
      if (!reason) {
        block(!blocked);
        window.dispatchEvent(new Event('blocks-changed'));
      }
      close();
      showToast(reason ? 'Shikoyat qabul qilindi' : blocked ? 'Blokdan chiqarildi' : 'Bloklandi','success');
    } catch { showToast('Qayta urinib ko‘ring','error'); }
    finally {setBusy(false)}
  };
  if (!isSupabaseConfigured && !summary && !actionLabel) return null;
  return <>
    {summary ? <button type="button" aria-label="Ishonch, baholar va sharhlar" aria-haspopup="dialog"
      onClick={() => {switchView('reviews');dialog.current?.showModal()}}>
      <strong><Star size={17} aria-hidden />{user?.trustScore ?? 1} ball</strong><span>Ishonch</span>
    </button> : <button type="button" className="reader-more" aria-label="Profil menyusi" aria-haspopup="dialog" onClick={e=>{
      setNativeShare(typeof navigator.share === "function");
      const rect=e.currentTarget.getBoundingClientRect();
      const el=dialog.current!;
      el.style.setProperty('--anchor-x',Math.max(12,innerWidth-rect.right)+'px');
      el.style.setProperty('--anchor-y',Math.min(innerHeight*.4,rect.bottom+6)+'px');
      switchView('menu');choose('');el.showModal();
    }}><Ellipsis size={21}/>{actionLabel}</button>}
    <dialog ref={dialog} className="kit-actions" data-view={view} aria-label={title}
      onClick={e=>{if(e.target===e.currentTarget&&!busy)close()}} onCancel={e=>{if(busy)e.preventDefault()}}>
      <div>
        <div className="actions-title">
          {!summary && view!=='menu' && <button disabled={busy} aria-label="Orqaga" onClick={()=>switchView('menu')}><ArrowLeft size={18}/></button>}
          <strong>{title}</strong>
          <button disabled={busy} aria-label="Yopish" onClick={close}><X size={18}/></button>
        </div>
        {view==='menu' && <>
          {!hasShareButton && nativeShare && <button onClick={()=>share(true)}><Share2/>Profilni ulashish</button>}
          {(!hasShareButton || nativeShare) && <button onClick={()=>share(false)}><Copy/>Havolani nusxalash</button>}
          <button onClick={()=>switchView('reviews')}><Star/>Baholar va sharhlar</button>
          {canReview && user?.id!==target && <>
            <hr/>
            <button className="danger" onClick={()=>switchView('report')}><Flag/>Shikoyat qilish</button>
            <button className="danger" onClick={()=>switchView('block')}><Ban/>{blockLabel}</button>
          </>}
        </>}
        {view==='reviews' && <>
          {verified && <p>Telegram orqali tasdiqlangan</p>}
          {!canReview ? <p>Baholarni ko‘rish uchun tizimga kiring.</p> : error ? <p>Ma’lumot yuklanmadi.</p> : reviews.length ?
            <><p>O‘rtacha baho {(reviews.reduce((n,r)=>n+r.stars,0)/reviews.length).toFixed(1)} / 5 · {reviews.length} baho</p>
              {reviews.map((r,i)=><p key={i}>{r.stars} / 5 · {r.body}</p>)}</> : <p>Hozircha baholar yo‘q.</p>}
        </>}
        {view==='block' && <>
          <p>{blocked?'Bu kitobxonni blokdan chiqarasizmi?':'Bu kitobxonni bloklaysizmi?'}</p>
          <button className="danger" disabled={busy} onClick={()=>submit()}><Ban/>{blockLabel}</button>
          <button disabled={busy} onClick={close}>Bekor qilish</button>
        </>}
        {view==='report' && <form onSubmit={e=>{
          e.preventDefault();
          const note=String(new FormData(e.currentTarget).get('note')||'').trim();
          if (category==='Boshqa sabab' && note.length<3) return showToast('Sababini yozing','error');
          void submit([category,note].filter(Boolean).join(' — '));
        }}>
          {['Firibgarlik','Spam va reklama','Haqoratli muomala','Noto‘g‘ri e’lon','Boshqa sabab'].map(item=>
            <label key={item}><input type="radio" required name="reason" checked={category===item} onChange={()=>choose(item)}/>{item}</label>)}
          <textarea aria-label="Izoh" name="note" placeholder={category==='Boshqa sabab'?'Sababini yozing':'Izoh (ixtiyoriy)'} maxLength={460}/>
          <button disabled={!category||busy} type="submit">Shikoyatni yuborish</button>
        </form>}
      </div>
    </dialog>
  </>;
}
