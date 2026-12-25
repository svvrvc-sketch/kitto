'use client';

import { useAuth } from '@/context/AuthContext';
import { supabase,isSupabaseConfigured } from '@/lib/supabase';
import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/context/ToastContext';
import { STORAGE_SAVED_KEY } from '@/services/db';

const changed = 'kitto:bookmarks';
const migrated = 'kitto_bookmarks_merged_v1';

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

function load() {
  const ids = new Set(readIds(STORAGE_SAVED_KEY));
  if (!localStorage.getItem(migrated)) {
    for (const key of ['kitto_saved_books', 'bookswap_saved_ids']) {
      readIds(key).forEach((id) => ids.add(id));
    }
    localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(Array.from(ids)));
    localStorage.setItem(migrated, '1');
  }
  return ids;
}

export function useBookmarks() {
  const [savedBookIds, setIds] = useState<Set<string>>(() => new Set());
  const {user}=useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    const sync = () => {
      try {
        setIds(load());
      } catch {
        setIds(new Set());
      }
    };
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener(changed, sync);
    window.addEventListener('pageshow', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(changed, sync);
      window.removeEventListener('pageshow', sync);
    };
  }, []);

  const save = useCallback(
    (id: string, removeOnly = false) => {
      try {
        const next = load();
        const removing = next.has(id);
        if (removeOnly && !removing) return;
        if (removing) next.delete(id);
        else next.add(id);
        localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(Array.from(next)));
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
            removing ? 'E’lon saqlanganlardan olib tashlandi' : 'E’lon Istaklarga saqlandi',
            removing ? 'info' : 'success',
          );
        }
      } catch {
        showToast('Bu brauzerda xatcho‘pni saqlab bo‘lmadi', 'error');
      }
    },
    [showToast,user],
  );

  return { savedBookIds, save };
}
