'use client';

import {useEffect, useState} from 'react';
import {useRouter} from 'next/navigation';
import {KittoImage} from '@/components/KittoImage';
import {isCatalogCover} from '@/lib/catalog-cover';
import {durationText} from '@/lib/exchangeDuration';
import type {SwapType,DurationPreset} from '@/types/book';
import {priceLabel} from '@/lib/listings';
import Link from 'next/link';
import {BookOpen, Check, ChevronLeft, ChevronRight, Plus, Search} from 'lucide-react';
import {Header} from '@/components/Header';
import {BottomNav} from '@/components/BottomNav';
import {BackLink} from '@/components/BackLink';
import {useAuth} from '@/context/AuthContext';
import {useToast} from '@/context/ToastContext';
import {supabase} from '@/lib/supabase';
import s from './wanted.module.css';

type Wanted = {id:string; title:string; author:string; mine:boolean;
  cover_url?:string;genre?:string;condition?:string;note?:string;region?:string;
  kind?:SwapType;budget?:number;period?:DurationPreset};
const kinds = {sale:'Sotib olish',gift:'Sovg‘aga olish',permanent:'Almashish',rent:'Ijaraga olish',temporary:'Bepul o‘qishga olish'};
const storage = process.env.NEXT_PUBLIC_SUPABASE_URL;
function RequestInfo({item}:{item:Wanted}){
  const cover = item.cover_url;
  const safe = cover && (isCatalogCover(cover) || (storage && cover.startsWith(storage+'/storage/v1/object/public/covers/')));
  const terms = [item.kind && kinds[item.kind],item.period && durationText(item.period),
    item.kind && item.budget && priceLabel(item.kind,item.budget),item.region].filter(Boolean).join(' · ');
  return <div className={s.info}>
    <div className={s.cover}>{safe ? <KittoImage src={cover} alt="" width={120} height={160}/> : <BookOpen size={25}/>}</div>
    <div>
      <h2>{item.title}</h2>
      {item.author && <p>{item.author}</p>}
      {terms && <strong>{terms}</strong>}
      <p>{[item.genre,item.condition].filter(Boolean).join(' · ')}</p>
      {item.note && <p>{item.note}</p>}
    </div>
  </div>
}
const pageSize = 20;

export default function WantedPage() {
  const {user,openAuthModal} = useAuth();
  const {showToast} = useToast();
  const [entries,setEntries] = useState<Wanted[]>([]);
  const [mine,setMine] = useState(false);
  const [query,setQuery] = useState('');
  const [page,setPage] = useState(0);
  const [version,reload] = useState(0);
  const router = useRouter();
  const [busy,setBusy] = useState(false);
  const [loading,setLoading] = useState(true);
  const [failed,setFailed] = useState(false);
  const [closing,setClosing] = useState('');

  useEffect(()=>{
    setMine(false);
    setPage(0);
    setClosing('');
  },[user?.id]);

  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);
    setFailed(false);
    const timer=setTimeout(async()=>{
      const {data,error}=await supabase.rpc('wanted_listings',{
        search_text:query.trim(),mine_only:mine,start_at:page*pageSize
      }).abortSignal(controller.signal);
      if(controller.signal.aborted) return;
      if (!error && !data?.length && page>0) {
        setPage(page-1);
        return;
      }
      setFailed(Boolean(error));
      setEntries(data || []);
      setLoading(false);
    },query ? 250 : 0);
    return ()=>{clearTimeout(timer);controller.abort()};
  },[mine,query,page,version,user?.id]);

  async function finish(id:string){
    if(!user || busy) return;
    setBusy(true);
    const {error}=await supabase.from('wanted_books').delete().eq('id',id).eq('reader',user.id).select('id').single();
    setBusy(false);
    if(error) return showToast('E’lon yopilmadi. Qayta urinib ko‘ring.','error');
    setClosing('');reload(v=>v+1);showToast('E’lon yopildi');
  }
  return <>
    <Header/>
    <main className={s.board}>
      <div className="menu-title"><BackLink compact fallback="/catalog"/><h1>Izlanayotgan kitoblar</h1></div>
      <div className={s.toolbar}>
        <div className={s.search}>
          <Search size={18}/>
          <input type="search" aria-label="E’lonlardan izlash" placeholder="Kitob yoki muallif" maxLength={200}
            value={query} onChange={e=>{setPage(0);setQuery(e.target.value)}}/>
        </div>
        <button className={s.primary} onClick={()=>user ? router.push('/wanted/new') : openAuthModal('E’lon berish uchun tizimga kiring')}>
          <Plus size={17}/>E’lon berish
        </button>
      </div>
      {user && <div className={s.tabs}>
        {['Barchasi','Mening e’lonlarim'].map((label,i)=><button key={label} aria-pressed={mine===!!i}
          onClick={()=>{setMine(!!i);setPage(0);setClosing('')}}>{label}</button>)}
      </div>}
      {loading ? <p role="status">Yuklanmoqda…</p> : failed ?
        <div className={s.empty+" kit-no-results"}><BookOpen aria-hidden/><p role="alert">E’lonlarni yuklab bo‘lmadi.</p><button onClick={()=>reload(v=>v+1)}>Qayta urinish</button></div> :
        !entries.length ? <div className={s.empty+" kit-no-results"}>
          <BookOpen size={48} strokeWidth={1.4}/>
          <h2>{query?'Mos e’lon yo‘q':mine?'Faol e’loningiz yo‘q':'Hozircha e’lonlar yo‘q'}</h2>
          {query?<button onClick={()=>setQuery('')}>Qidiruvni tozalash</button>:<p>Izlayotgan kitobingizni yozing. Kitob topilsa, Telegram orqali xabar beramiz.</p>}
        </div> :
        <ul>{entries.slice(0,pageSize).map(item=><li key={item.id}>
          <RequestInfo item={item}/>
          <div className={s.actions}>
            {item.mine ? closing===item.id ? <>
              <button disabled={busy} onClick={()=>setClosing('')}>Bekor qilish</button>
              <button disabled={busy} onClick={()=>finish(item.id)}>E’lonni yopish</button>
            </> : <>
              <Link href={'/catalog?q='+encodeURIComponent(item.title)}>Katalogdan izlash</Link>
              <button onClick={()=>setClosing(item.id)}><Check size={16}/>Topdim</button>
            </> : <Link href={'/add-book?'+new URLSearchParams({wantedTitle:item.title,wantedAuthor:item.author,section:item.kind || "permanent"})}>Menda bor <ChevronRight size={16}/></Link>}
          </div>
        </li>)}</ul>}
      {!loading && !failed && (page>0 || entries.length>pageSize) && <div className={s.tabs}>
        <button disabled={!page} onClick={()=>setPage(page-1)}><ChevronLeft size={16}/>Oldingi</button>
        <button disabled={entries.length<=pageSize} onClick={()=>setPage(page+1)}>Keyingi<ChevronRight size={16}/></button>
      </div>}
    </main>
    <BottomNav/>
  </>;
}
