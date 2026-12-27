'use client';

import { launchData } from '@/lib/telegram-launch';
import { useAuth } from '@/context/AuthContext';
import { supabase,isSupabaseConfigured } from '@/lib/supabase';
import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/context/ToastContext';
import { STORAGE_SAVED_KEY } from '@/services/db';

const changed = 'kitto:bookmarks';


function readIds(key: string): string[] {
  const raw = localStorage.getItem(key);
  if (!raw) return [];
  try {
    const ids = JSON.parse(raw);
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function useBookmarks() {
  const [savedBookIds, setIds] = useState<Set<string>>(() => new Set());
  const {user}=useAuth();
  const key = STORAGE_SAVED_KEY + ':' + (user?.id || (launchData() ? 'telegram-guest' : 'guest'));
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    const sync = () => {
      try {
        setIds(new Set(readIds(key)));
      } catch {
        setIds(new Set());
      }
    };
    sync();
    if (isSupabaseConfigured && user?.id) {
      const initial = localStorage.getItem(key);
      void supabase.from('reader_saves').select('book').eq('reader',user.id).then(({data,error})=>{
        if (!active || error || !data || initial !== localStorage.getItem(key)) return;
        const saved = data.map(row=>String(row.book));
        setIds(new Set(saved));
        try { localStorage.setItem(key,JSON.stringify(saved)); } catch {}
      });
    }
    window.addEventListener('storage', sync);
    window.addEventListener(changed, sync);
    window.addEventListener('pageshow', sync);
    return () => {
      active=false;
      window.removeEventListener('storage', sync);
      window.removeEventListener(changed, sync);
      window.removeEventListener('pageshow', sync);
    };
  }, [key,user?.id]);

  const save = useCallback(
    (id: string, removeOnly = false) => {
      try {
        const next = new Set(readIds(key));
        const removing = next.has(id);
        if (removeOnly && !removing) return;
        if (removing) next.delete(id);
        else next.add(id);
        localStorage.setItem(key, JSON.stringify(Array.from(next)));
        window.dispatchEvent(new Event(changed));
        if(user && isSupabaseConfigured) {
          const table=supabase.from('reader_saves');
          void (removing?table.delete().eq('book',id):table.insert({book:id})).then(({error})=>{
            if(error && error.code!=='23505')showToast('Saqlashlar soni yangilanmadi','info');
            window.dispatchEvent(new Event('kitto:popular'));
          });
        }
        if (!removeOnly) {
          showToast(
            removing ? 'E’lon saqlanganlardan olib tashlandi' : 'E’lon saqlandi',
            removing ? 'info' : 'success',
          );
        }
      } catch {
        showToast('Bu brauzerda xatcho‘pni saqlab bo‘lmadi', 'error');
      }
    },
    [showToast,user,key],
  );

  return { savedBookIds, save };
}
