import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChatMessage } from '@/types/chat';
import { norm } from '@/lib/reader';
import { useToast } from '@/context/ToastContext';

type Preferences = { pinned: string[]; drafts: Record<string,string> };
const empty: Preferences = { pinned: [], drafts: {} };

export function useChatTools(user: string, thread: string | null, messages: ChatMessage[]) {
  const { showToast } = useToast();
  const key = 'kitto:chat-tools:' + user;
  const [stored,setStored] = useState({key:'', value:empty});
  const prefs = stored.key===key ? stored.value : empty;
  const composer = useRef<HTMLTextAreaElement>(null);
  const [reply,setReply] = useState('');
  const [actions,setActions] = useState('');
  const [query,search] = useState<string|null>(null);
  const [cursor,select] = useState(0);
  const [away,setAway] = useState(false);

  useEffect(()=>{
    if (!user) return;
    try {
      const value = JSON.parse(localStorage.getItem(key) || 'null');
      setStored({key,value:Array.isArray(value?.pinned) && value.drafts && typeof value.drafts==='object' ? value : empty});
    } catch { setStored({key,value:empty}); }
  },[key,user]);

  useEffect(()=>{
    setReply(''); setActions(''); search(null); select(0); setAway(false);
  },[thread,user]);

  function update(value: Preferences) {
    setStored({key,value});
    try { localStorage.setItem(key,JSON.stringify(value)); }
    catch { showToast('Brauzerda saqlash uchun joy yetarli emas.', 'error'); }
  }
  function draft(text:string) {
    if (!thread) return;
    const drafts = {...prefs.drafts};
    if (text) drafts[thread]=text; else delete drafts[thread];
    update({...prefs,drafts});
  }
  function forget(ids:string[]) {
    const drafts = {...prefs.drafts};
    ids.forEach(id => delete drafts[id]);
    update({drafts,pinned:prefs.pinned.filter(k=>!ids.includes(k))});
  }
  function pin(ids:string[]) {
    const pinned = ids.some(id=>prefs.pinned.includes(id)) ? prefs.pinned.filter(k=>!ids.includes(k)) : [ids[0],...prefs.pinned];
    update({...prefs,pinned});
  }
  const byId = useMemo(()=>new Map(messages.map(m=>[m.id,m])),[messages]);
  const matches = useMemo(()=>{
    const q = norm(query || '').trim();
    return q ? messages.filter(m=>norm(m.text || '').includes(q)) : [];
  },[messages,query]);
  const index = matches.length ? cursor % matches.length : 0;
  const current = matches[index]?.id;
  function jump(id:string) {
    const el=document.getElementById('chat-msg-'+id);
    el?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    el?.focus({preventScroll:true});
  }
  useEffect(()=>{if(current) jump(current);},[current]);
  async function copy(text:string) {
    setActions('');
    try { await navigator.clipboard.writeText(text); showToast('Xabar nusxalandi','success'); }
    catch { showToast('Xabar matnini belgilang va nusxalang.','info'); }
  }
  return { ...prefs, draft, pin, forget, byId, composer, reply:byId.get(reply), setReply, actions, setActions, copy,
    query, search:(q:string|null)=>{search(q);select(0);}, index, current, count:matches.length,
    move:(step:number)=>{if(matches.length)select((index+step+matches.length)%matches.length);},
    jump,away,setAway,reset:()=>update(empty) };
}
