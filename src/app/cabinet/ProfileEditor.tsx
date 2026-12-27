'use client';

import { useState, type FormEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { TelegramContact } from '@/components/TelegramContact';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { UZBEKISTAN_REGIONS, normalizeRegionName } from '@/lib/regions';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import styles from './editor.module.css';

export function ProfileEditor({ genres, close }: { genres: string[]; close?: () => void }) {
  const {user, updateProfile} = useAuth();
  const {showToast} = useToast();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [draft,setDraft] = useState<{name:string;age:string;city:string;bio:string;genres:string[]}>();
  if (!user) return null;
  const current = draft ?? {
    name:user.name, age:String(user.age ?? ''), city:normalizeRegionName(user.city),
    bio:user.bio ?? '', genres:user.favoriteGenres ?? []
  };
  const change = (patch:Partial<typeof current>) => setDraft({...current,...patch});
  const save = async (event:FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const name = current.name.trim();
    if (!name) return setError('Ismni kiriting.');
    const age = current.age ? Number(current.age) : undefined;
    if (age !== undefined && (!Number.isInteger(age) || age<7 || age>110)) return setError('Yosh 7 dan 110 gacha bo‘lishi kerak.');
    const fields = {name,age,city:current.city,bio:current.bio.trim() || undefined,favoriteGenres:current.genres};
    setBusy(true);
    setError('');
    try {
      if (isSupabaseConfigured) {
        const result = await supabase.from('profiles').update({
          name, age:age ?? null, city:fields.city, bio:fields.bio ?? null, favorite_genres:fields.favoriteGenres
        }).eq('id',user.id).select('id').single();
        if (result.error || result.data?.id !== user.id) throw new Error('Profile update failed');
      }
      updateProfile(fields,user.id);
      setDraft(undefined);
      close?.();
      showToast('Profil saqlandi');
    } catch {
      setError('Profil saqlanmadi. Qayta urinib ko‘ring.');
    } finally { setBusy(false); }
  };
  return <form className={styles.editor} onSubmit={save} aria-label="Profilni tahrirlash">
    <fieldset disabled={busy}>
      <legend>Shaxsiy ma’lumotlar</legend>
      <div className={styles.fields}>
        <label>Ism va familiya
          <input autoComplete="name" required maxLength={80} value={current.name} onChange={e=>change({name:e.target.value})}/>
        </label>
        <label>Hudud
          <select value={current.city} onChange={e=>change({city:e.target.value})}>
            {!UZBEKISTAN_REGIONS.some(r=>r.name===current.city) && <option value={current.city}>{current.city}</option>}
            {UZBEKISTAN_REGIONS.map(r=><option key={r.id}>{r.name}</option>)}
          </select>
        </label>
        <label>Yosh
          <input type="number" min={7} max={110} inputMode="numeric" placeholder="—" value={current.age} onChange={e=>change({age:e.target.value})}/>
        </label>
      </div>
      <label>O‘zim haqimda
        <textarea rows={2} maxLength={Math.max(300,user.bio?.length ?? 0)} placeholder="Sevimli kitoblarim va qiziqishlarim" value={current.bio} onChange={e=>change({bio:e.target.value})}/>
      </label>
      <details>
        <summary>Sevimli janrlar <span>{current.genres.length} ta</span><ChevronDown size={16}/></summary>
        <div className={styles.genres}>
          {Array.from(new Set([...genres,...current.genres])).map(g=>{
            const active=current.genres.includes(g);
            return <button type="button" key={g} aria-pressed={active} onClick={()=>change({genres:active?current.genres.filter(x=>x!==g):[...current.genres,g]})}>
              {active && <Check size={14}/>}{g}
            </button>;
          })}
        </div>
      </details>
      <TelegramContact user={user}/>
      {error && <p role="alert">{error}</p>}
      <div className={styles.actions}>
        <button type="button" onClick={()=>{setDraft(undefined);setError('');close?.();}}>Bekor qilish</button>
        <button type="submit">{busy?'Saqlanmoqda…':'Saqlash'}</button>
      </div>
    </fieldset>
  </form>;
}
