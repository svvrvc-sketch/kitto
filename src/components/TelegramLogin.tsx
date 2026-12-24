'use client';

import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const headers = {'Content-Type':'application/json','X-Kitto-Login':'1'};

export function TelegramLogin({disabled=false,onSuccess}:{disabled?:boolean;onSuccess?:()=>void}) {
  const [link,setLink]=useState('');
  const [retry,setRetry]=useState(0);
  const [code,setCode]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);

  useEffect(()=>{
    const controller=new AbortController();
    setError('');
    setLink('');
    fetch('/api/auth/send-telegram-code',{method:'POST',headers,signal:controller.signal})
      .then(async response=>{
        const data=await response.json();
        if (controller.signal.aborted) return;
        if (response.ok && data.link) setLink(data.link);
        else setError(data.error || 'Botga ulanish imkoni bo‘lmadi.');
      }).catch(()=>{if (!controller.signal.aborted) setError('Tarmoqni tekshirib, qayta urining.');});
    return ()=>controller.abort();
  },[retry]);

  async function verify(event:React.FormEvent) {
    event.preventDefault();
    if (busy || disabled || code.length!==6) return;
    setBusy(true);
    setError('');
    try {
      const response=await fetch('/api/auth/verify-telegram-code',{method:'POST',headers,body:JSON.stringify({code})});
      const data=await response.json();
      if (!response.ok || !data.token_hash) {
        setError(data.error || 'Kodni tekshiring.');
        if (response.status===410) setLink('');
        return;
      }
      const result=await supabase.auth.verifyOtp({token_hash:data.token_hash,type:'email'});
      if (result.error || !result.data.session) {
        setLink('');
        setError('Kirishni yakunlab bo‘lmadi. Yangi kod oling.');
        return;
      }
      onSuccess?.();
    } catch {
      setError('Ulanishda xatolik. Qayta urining.');
    } finally {
      setBusy(false);
    }
  }

  return <form className="space-y-2.5" onSubmit={verify}>
    <p className="text-sm text-stone-600 dark:text-stone-300">
      Botda «Start»ni bosing. Birinchi kirishda raqamingizni botga ulashing.
    </p>
    {link ? <>
      <a href={disabled ? undefined : link} target="_blank" rel="noopener noreferrer"
         aria-disabled={disabled} className="flex items-center justify-center gap-2 rounded-xl bg-teal-700 text-white text-sm font-semibold min-h-11 aria-disabled:opacity-50">
        <Send size={17}/> Telegram botga o‘tish
      </a>
      <label className="block text-left text-xs font-semibold" htmlFor="telegram-code">Bot yuborgan 6 xonali kod</label>
      <input id="telegram-code" type="text" inputMode="numeric" autoComplete="one-time-code"
        pattern="[0-9]{6}" required value={code} placeholder="••••••"
        className="w-full text-center tracking-[.35em] bg-transparent text-lg min-h-11 border"
        onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))}/>
      <button className="w-full min-h-11 bg-teal-700 text-white text-sm font-semibold rounded-xl"
        disabled={disabled || busy || code.length!==6}>{busy?'Tekshirilmoqda…':'Kirish'}</button>
    </> : error ? <button type="button" onClick={()=>setRetry(n=>n+1)} className="underline">Qayta urinish</button>
      : <p role="status">Botga ulanmoqda…</p>}
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
  </form>;
}
