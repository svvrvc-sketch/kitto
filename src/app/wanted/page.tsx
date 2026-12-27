'use client';

import {useEffect, useState, type FormEvent} from 'react';
import Link from 'next/link';
import {BookOpen, Check, ChevronLeft, ChevronRight, Plus, Search, X} from 'lucide-react';
import {Header} from '@/components/Header';
import {BottomNav} from '@/components/BottomNav';
import {BackLink} from '@/components/BackLink';
import {useAuth} from '@/context/AuthContext';
import {useToast} from '@/context/ToastContext';
import {supabase} from '@/lib/supabase';
import s from './wanted.module.css';

type Wanted = {id:string; title:string; author:string; mine:boolean};
const pageSize = 20;

export default function WantedPage() {
  const {user,openAuthModal} = useAuth();
  const {showToast} = useToast();
  const [entries,setEntries] = useState<Wanted[]>([]);
  const [mine,setMine] = useState(false);
  const [query,setQuery] = useState('');
  const [page,setPage] = useState(0);
  const [version,reload] = useState(0);
  const [editing,edit] = useState(false);
  const [busy,setBusy] = useState(false);
  const [loading,setLoading] = useState(true);
  const [failed,setFailed] = useState(false);
  const [closing,setClosing] = useState('');
  const [error,setError] = useState('');
  const [title,setTitle] = useState('');
  const [author,setAuthor] = useState('');

  useEffect(()=>{
    setMine(false);
    setPage(0);
    edit(false);
    setClosing('');
    setTitle('');
    setAuthor('');
  },[user?.id]);

  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);
    setFailed(false);
    const timer=setTimeout(async()=>{
      const {data,error}=await supabase.rpc('wanted_board',{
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

  function toggleForm(){
    if(!user) return openAuthModal('E’lon berish uchun tizimga kiring');
    setError('');
    edit(!editing);
  }
  async function publish(event:FormEvent){
    event.preventDefault();
    if(!user || busy) return;
    if(!title.trim()) return setError('Kitob nomini kiriting.');
    setBusy(true);
    const {error}=await supabase.from('wanted_books').insert({title:title.trim(),author:author.trim()});
    setBusy(false);
    if(error) return setError(error.code==='23505'?'Bu kitob uchun e’lon bergansiz.':'E’lon saqlanmadi. Qayta urinib ko‘ring.');
    setTitle('');setAuthor('');setQuery('');setPage(0);setMine(true);edit(false);
    reload(v=>v+1);
    showToast('E’lon joylandi');
  }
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
      <div className="menu-title"><BackLink compact fallback="/catalog"/><h1>Kerakli kitoblar</h1></div>
      <div className={s.toolbar}>
        <div className={s.search}>
          <Search size={18}/>
          <input type="search" aria-label="E’lonlardan izlash" placeholder="Kitob yoki muallif" maxLength={200}
            value={query} onChange={e=>{setPage(0);setQuery(e.target.value)}}/>
        </div>
        <button className={s.primary} onClick={toggleForm} disabled={busy} aria-expanded={editing}>
          {editing?<X size={17}/>:<Plus size={17}/>}{editing?'Yopish':'E’lon berish'}
        </button>
      </div>
      {editing && <form onSubmit={publish}>
        <h2>Qaysi kitobni izlayapsiz?</h2>
        <div className={s.inputs}>
          <label>Kitob nomi<input required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label>
          <label>Muallif<input placeholder="Ixtiyoriy" maxLength={90} value={author} onChange={e=>setAuthor(e.target.value)}/></label>
        </div>
        <p>Kitob nomi va muallifi hammaga ko‘rinadi. Mos kitob joylansa, Telegram bot orqali xabar olasiz.</p>
        {error && <p role="alert">{error}</p>}
        <button className={s.primary} disabled={busy || !title.trim()}>{busy?'Saqlanmoqda…':'Joylash'}</button>
      </form>}
      {user && <div className={s.tabs}>
        {['Barchasi','Mening e’lonlarim'].map((label,i)=><button key={label} aria-pressed={mine===!!i}
          onClick={()=>{setMine(!!i);setPage(0);setClosing('')}}>{label}</button>)}
      </div>}
      {loading ? <p role="status">Yuklanmoqda…</p> : failed ?
        <div className={s.empty}><p role="alert">E’lonlarni yuklab bo‘lmadi.</p><button onClick={()=>reload(v=>v+1)}>Qayta urinish</button></div> :
        !entries.length ? <div className={s.empty}>
          <BookOpen size={48} strokeWidth={1.4}/>
          <h2>{query?'Mos e’lon yo‘q':mine?'Faol e’loningiz yo‘q':'Hozircha e’lonlar yo‘q'}</h2>
          {query?<button onClick={()=>setQuery('')}>Qidiruvni tozalash</button>:!editing&&<p>Izlayotgan kitobingizni yozing. Kitob topilsa, Telegram orqali xabar beramiz.</p>}
        </div> :
        <ul>{entries.slice(0,pageSize).map(item=><li key={item.id}>
          <div><h2>{item.title}</h2>{item.author && <p>{item.author}</p>}</div>
          <div className={s.actions}>
            {item.mine ? closing===item.id ? <>
              <button disabled={busy} onClick={()=>setClosing('')}>Bekor qilish</button>
              <button disabled={busy} onClick={()=>finish(item.id)}>E’lonni yopish</button>
            </> : <>
              <Link href={'/catalog?q='+encodeURIComponent(item.title)}>Katalogdan izlash</Link>
              <button onClick={()=>setClosing(item.id)}><Check size={16}/>Topdim</button>
            </> : <Link href={'/add-book?'+new URLSearchParams({wantedTitle:item.title,wantedAuthor:item.author})}>Menda bor <ChevronRight size={16}/></Link>}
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
