'use client';

import { MobileBar } from '@/components/MobileBar';
import { groupChats } from '@/components/chat/groupChats';
import { useThreadPress } from '@/components/chat/useThreadPress';
import { useChatTools } from '@/components/chat/useChatTools';
import { BackLink } from "@/components/BackLink";
import { KittoImage } from '@/components/KittoImage';
import {norm} from '@/lib/reader'
import { useLayer } from '@/components/useLayer';
import React, { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Pin, PinOff, Reply, Copy, ChevronUp, ChevronDown, ArrowDown, Ellipsis,
  MessageSquare,
  ArrowLeft,
  Send,
  BookOpen,
  Check,
  CheckCheck,
  Search,
  X,
  ChevronRight,
  Compass,
  UserPlus,
  Trash2, Pencil,
  Sun,
  Moon,
} from 'lucide-react';
import { useChat } from '@/context/ChatContext';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Sidebar } from '@/components/Sidebar';
import { Logo } from '@/components/Logo';
import { ExchangeProposalCard } from '@/components/chat/ExchangeProposalCard';
import { booksService } from '@/services/db';
import { Book } from '@/types/book';
import { useToast } from '@/context/ToastContext';
import { BottomNav } from '@/components/BottomNav';

import { supabase, isSupabaseConfigured } from '@/lib/supabase';

function ThreadCount({value}:{value:number}) { return value ? <span>{value}</span> : null; }

function ChatAvatar({src,name}:{src?:string,name:string}) {
  const [failed,setFailed] = useState('');
  return <span className="chat-avatar" aria-hidden="true">
    {src && src !== failed
      ? <KittoImage src={src} alt="" width={44} height={44} onError={()=>setFailed(src)} />
      : (name || 'K').charAt(0).toUpperCase()}
  </span>;
}

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const months = ['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
function dayLabel(value: string) {
  const day = new Date(value);
  if (!Number.isFinite(day.getTime())) return '';
  const today = new Date();
  if (day.toDateString() === today.toDateString()) return 'Bugun';
  today.setDate(today.getDate() - 1);
  if (day.toDateString() === today.toDateString()) return 'Kecha';
  return day.getDate() + ' ' + months[day.getMonth()] + ' ' + day.getFullYear();
}

// Pure web audio chime for realistic incoming message
function playIncomingPing() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch {
    // Ignore audio autoplays restrictions
  }
}

function MessagesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const threadParam = searchParams.get('thread');
  const bookIdParam = searchParams.get('bookId');

  const { user, isAuthenticated, openAuthModal, updateProfile } = useAuth();
  const { showToast } = useToast();
  const {
    threads,
    activeThreadId,
    setActiveThreadId,
    sendMessage, changeMessage,
    startConversation,
    updateProposalStatus,
    markAsRead,
    deleteThread, clearAllChats,
  } = useChat();


  const [searchThreadsQuery, setSearchThreadsQuery] = useState('');
  const [threadFilter, setThreadFilter] = useState<'all'|'unread'|'pinned'>('all');
  const [edit,setEdit]=useState<{id:string;text:string}|null>(null);
  const [changing,setChanging]=useState(false);
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const layer = useLayer(isNewChatModalOpen, () => setIsNewChatModalOpen(false), 'Yangi suhbat');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [newChatSearch, setNewChatSearch] = useState('');
  const [recipient, setRecipient] = useState('');
  const openReaderSearch = () => {
    setRecipient('');
    setNewChatSearch('');
    setIsNewChatModalOpen(true);
  };
  const [allBooks, setAllBooks] = useState<Book[]>([]);

  // Global theme
  const { isDark, toggleTheme } = useTheme();



  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentUserId = user?.id || '';
  const openedLink = useRef('');
  useEffect(() => {
    openedLink.current = '';
  }, [bookIdParam, threadParam, currentUserId]);

  // Load books
  useEffect(() => {
    booksService.getBooks().then((b) => setAllBooks(b)).catch(() => {});
  }, []);

  // Handle bookId query parameter from book card click
  useEffect(() => {
    if (!threadParam && bookIdParam && currentUserId && allBooks.length > 0 && !openedLink.current) {
      const targetBook = allBooks.find((b) => b.id === bookIdParam);
      if (targetBook) {
        openedLink.current = 'book';
        const tId = startConversation(targetBook);
        setActiveThreadId(tId);
      }
    }
  }, [threadParam, bookIdParam, currentUserId, allBooks, startConversation, setActiveThreadId]);

  // Sync thread from query param
  useEffect(() => {
    if (threadParam && openedLink.current !== 'thread' && threads.some((t) => t.id === threadParam)) {
      openedLink.current = 'thread';
      setActiveThreadId(threadParam);
      markAsRead(threadParam);
    }
  }, [threadParam, threads, setActiveThreadId, markAsRead]);

  // Search affects only the list, not the open conversation.
  const conversations = useMemo(
    () => groupChats(threads, currentUserId, activeThreadId),
    [threads, currentUserId, activeThreadId]
  );

  const activeThread = useMemo(() => {
    return conversations.find((t) => t.id === activeThreadId) || null;
  }, [conversations, activeThreadId]);

  useEffect(() => {
    activeThread?.books.forEach(t => {
      if (t.messages.some(m=>!m.isRead && m.senderId!==currentUserId)) markAsRead(t.id);
    });
  }, [activeThread, currentUserId, markAsRead]);

  const peerId = activeThread?.initiatorId === currentUserId ? activeThread?.ownerId : activeThread?.initiatorId;
  const peerName = (activeThread?.initiatorId === currentUserId ? activeThread?.ownerName : activeThread?.initiatorName) || 'Kitobxon';
  const peerKey = JSON.stringify(Array.from(new Set(conversations.map(t =>
    t.ownerId === currentUserId ? t.initiatorId : t.ownerId
  ).filter(Boolean))).sort());
  const [avatars,setAvatars] = useState<Record<string,string>>({});
  useEffect(() => {
    const ids: string[] = JSON.parse(peerKey);
    if (!isSupabaseConfigured || !ids.length) return;
    const controller = new AbortController();
    async function loadPhotos() {
      const photos: Record<string,string> = {};
      for (let i=0; i<ids.length; i+=50) {
        const {data,error} = await supabase.from('profiles').select('id,avatar,avatar_url')
          .in('id',ids.slice(i,i+50)).abortSignal(controller.signal);
        if (controller.signal.aborted) return;
        if (error) { console.warn('Chat avatars',error.message); break; }
        for (const row of data || []) photos[row.id] = row.avatar || row.avatar_url || '';
      }
      setAvatars(photos);
    }
    void loadPhotos();
    return () => controller.abort();
  },[peerKey]);

  const messages = useMemo(() => {
    return activeThread?.messages ?? [];
  }, [activeThread]);

  const tools = useChatTools(currentUserId, activeThreadId, messages);
  const inputText = edit ? edit.text : activeThreadId ? tools.drafts[activeThreadId] || '' : '';
  const pinned = useMemo(() => conversations.filter(t=>t.ids.some(id=>tools.pinned.includes(id))).map(t=>t.id), [conversations,tools.pinned]);
  useEffect(()=>{setEdit(null);},[activeThreadId]);

  const userThreads = useMemo(() => {
    let list = threadFilter === 'unread' ? conversations.filter(t => t.messages?.some(m => !m.isRead && m.senderId !== currentUserId)) : conversations;
    if (threadFilter==='pinned') list = list.filter(t=>pinned.includes(t.id));
    if (searchThreadsQuery.trim()) {
      const q = norm(searchThreadsQuery);
      list = list.filter((t) => {
        const otherParty =
          t.initiatorId === currentUserId ? t.ownerName : t.initiatorName;
        return (
          t.books.some(b=>norm(b.bookTitle || "").includes(q)) ||
          (otherParty && norm(otherParty).includes(q)) ||
          t.messages?.some(m=>norm(m.text||'').includes(q))
        );
      });
    }

    return [...list.filter(t=>pinned.includes(t.id)), ...list.filter(t=>!pinned.includes(t.id))];
  }, [conversations, currentUserId, searchThreadsQuery, threadFilter,pinned]);

  const closeActions=tools.setActions;
  const actionsRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if (!tools.actions) return;
    actionsRef.current?.scrollIntoView({block:'nearest'});
    const close=(e:KeyboardEvent)=>{if(e.key==='Escape') closeActions('');};
    document.addEventListener('keydown',close);
    return ()=>document.removeEventListener('keydown',close);
  },[tools.actions,closeActions]);

  const lastSeen = useRef({ thread: activeThreadId, count: 0 });
  const nearBottom = useRef(true);
  const inbox = useRef<HTMLDivElement>(null);
  const threadMenu = useRef<HTMLDialogElement>(null);
  const [targetId, targetThread] = useState('');
  const [confirmDelete, askDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const target = conversations.find(t => t.ids.includes(targetId));
  const press = useThreadPress(id => {
    if (threadMenu.current?.open) return;
    targetThread(id);
    askDelete(false);
  });
  useEffect(() => {
    const dialog = threadMenu.current;
    if (target && !dialog?.open) dialog?.showModal();
    if (!target) dialog?.close();
  }, [target]);
  async function removeThread() {
    if (!target || deleting) return;
    setDeleting(true);
    try {
      await deleteThread(target.ids);
      tools.forget(target.ids);
      if (target.ids.includes(threadParam || "") || (bookIdParam && activeThreadId === target.id)) router.replace('/messages');
      showToast('Suhbat o‘chirildi', 'success');
    } catch {
      showToast('Suhbatni o‘chirib bo‘lmadi', 'error');
    } finally {
      setDeleting(false);
    }
  }
  const menu = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const root = inbox.current;
    const viewport = window.visualViewport;
    if (!root || !viewport) return;
    const fit = () => {
      root.style.setProperty('--visible-height', viewport.height + 'px');
      root.style.setProperty('--visible-top', viewport.offsetTop + 'px');
    };
    fit();
    viewport.addEventListener('resize', fit);
    viewport.addEventListener('scroll', fit);
    const log = root.querySelector('.chat-log');
    const observer = new ResizeObserver(() => {
      if (log && nearBottom.current) log.scrollTop = log.scrollHeight;
    });
    if (log) observer.observe(log);
    return () => {
      observer.disconnect();
      viewport.removeEventListener('resize', fit);
      viewport.removeEventListener('scroll', fit);
    };
  }, [activeThread?.id, currentUserId]);
  useEffect(() => {
    const previous = lastSeen.current;
    const entering = previous.thread !== activeThreadId || previous.count === 0;
    lastSeen.current = {thread: activeThreadId, count: messages.length};
    if (!entering && messages.length <= previous.count) return;
    const incoming = messages[messages.length - 1]?.senderId !== currentUserId;
    if (!entering && incoming) {
      playIncomingPing();
      if (!nearBottom.current) return;
    }
    const instant = entering || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    messagesEndRef.current?.scrollIntoView({behavior: instant ? 'instant' : 'smooth', block:'nearest'});
  }, [messages, activeThreadId, currentUserId]);

  async function change(id:string,text:string|null) {
    if (!activeThreadId || changing) return;
    if (text===null && !window.confirm('Xabar ikkala suhbatdosh uchun ham o‘chirilsinmi?')) return;
    setChanging(true);
    try {
      await changeMessage(tools.byId.get(id)?.conversationId || activeThreadId,id,text);
      setEdit(prev=>prev?.id===id?null:prev);
      tools.setActions('');
      showToast(text===null?'Xabar o‘chirildi':'Xabar tahrirlandi','success');
    } catch {
      showToast('O‘zgarish saqlanmadi. Qayta urining.','error');
    } finally { setChanging(false); }
  }

  const handleSendMessage = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || !activeThreadId || !activeThread || changing) return;
    if (edit) { void change(edit.id,inputText.trim()); return; }
    const destination = tools.reply?.conversationId || activeThreadId;
    sendMessage(destination,inputText.trim(),tools.reply?.id);
    if (destination !== activeThreadId) setActiveThreadId(destination);
    tools.setReply('');
    tools.setActions('');
    tools.draft('');
  };

  const proposalThread = (id:string) => messages.find(m=>m.proposal?.proposal_id===id)?.conversationId || activeThreadId!;
  const handleAcceptProposal = async (proposalId: string) => {
    if (!activeThreadId) return;
    try{await updateProposalStatus(proposalThread(proposalId), proposalId, 'accepted');}catch{return showToast('Taklif yangilanmadi. Qayta tekshiring.', 'error')}
    showToast('Almashish taklifi qabul qilindi!', 'success');
  };

  const handleDeclineProposal = async (proposalId: string) => {
    if (!activeThreadId) return;
    try{await updateProposalStatus(proposalThread(proposalId), proposalId, 'declined');}catch{return showToast('Taklif yangilanmadi. Qayta tekshiring.', 'error')}
    showToast('Taklif rad etildi', 'info');
  };

  const handleCompleteProposal = async (proposalId: string) => {
    if (!activeThreadId) return;
    try {
      await updateProposalStatus(proposalThread(proposalId), proposalId, 'completed');
      const currentTrust = user?.trustScore || 0;
      updateProfile({
        trustScore: currentTrust + 1,
        completedSwaps: (user?.completedSwaps || 0) + 1,
      });
      showToast('Almashuv muvaffaqiyatli yakunlandi! Profilingizga +1 ishonch bali qo\'shildi.', 'success');
    } catch {
      showToast('Xatolik yuz berdi, qaytadan urinib ko\'ring', 'error');
    }
  };

  const handleStartNewChatWithBook = (book: Book) => {
    const threadId = startConversation(book);
    if (!threadId) return showToast('Bu kitobxonga yozib bo‘lmaydi', 'error');
    setThreadFilter('all');
    setSearchThreadsQuery('');
    setActiveThreadId(threadId);
    setIsNewChatModalOpen(false);
  };

  const handleClearAllChatsConfirm = () => {
    if (window.confirm('Barcha yozishmalar tarixini tozalashni tasdiqlaysizmi? Yangi toza suhbatlar boshlash mumkin bo\'ladi.')) {
      clearAllChats();
      tools.reset();
      showToast('Suhbatlar tarixi tozalandi', 'info');
    }
  };

  // If not authenticated
  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-[#F6F2E9] dark:bg-stone-950 flex flex-col justify-center items-center p-4 max-sm:pt-16 max-sm:pb-24">
        <div className="guest-inbox absolute inset-x-0 top-0"><MobileBar title="Suhbatlar" /></div>
        <div className="max-w-md w-full bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 rounded-3xl p-8 sm:p-10 text-center shadow-xl">
          <div className="w-16 h-16 rounded-full bg-teal-500/10 text-teal-600 flex items-center justify-center mx-auto mb-4 border border-teal-500/20">
            <MessageSquare className="w-8 h-8 stroke-[1.8]" />
          </div>
          <h1 className="font-sans text-2xl font-extrabold text-stone-900 dark:text-stone-100 mb-2">
            Suhbatlarim
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 mb-6 leading-relaxed">
            Kitobxonlarga yozish uchun tizimga kiring.
          </p>

          <button
            onClick={() => openAuthModal()}
            className="w-full py-3.5 px-5 rounded-2xl bg-teal-600 hover:bg-teal-700 active:scale-98 text-white font-bold text-xs tracking-wide shadow-md flex items-center justify-center gap-2.5 transition-all"
          >
            <span>Kirish</span>
          </button>

          <div className="mt-5">
            <BackLink fallback="/catalog" />
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  // Threads belong to a book. Choose its owner before asking for the title.
  const words = norm(newChatSearch).split(' ').filter(Boolean);
  const matchesByOwner = new Map<string, Book[]>();
  const recent = new Map<string, (typeof conversations)[number]>();
  if (isNewChatModalOpen) {
    for (const thread of [...conversations].sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt))) {
      const owner = thread.ownerId !== currentUserId;
      const id = owner ? thread.ownerId : thread.initiatorId;
      const name = owner ? thread.ownerName : thread.initiatorName;
      if (id && !recent.has(id) && words.every(word=>norm(name || '').includes(word))) recent.set(id, thread);
    }
  }
  if (isNewChatModalOpen && words.length) {
    for (const book of allBooks) {
      if (!book.ownerId || book.ownerId === currentUserId || book.status !== 'active' || book.isCompleted) continue;
      const name = norm(book.ownerName || '');
      if (!words.every(word => name.includes(word))) continue;
      const group = matchesByOwner.get(book.ownerId);
      if (group) group.push(book);
      else matchesByOwner.set(book.ownerId, [book]);
    }
  }
  const readers = Array.from(matchesByOwner).sort(([a, booksA], [b, booksB]) =>
    Number(recent.has(b))-Number(recent.has(a)) ||
    Number(norm(booksB[0].ownerName).startsWith(words[0]))-Number(norm(booksA[0].ownerName).startsWith(words[0]))
  );
  const contacts = Array.from(recent).filter(([id])=>!matchesByOwner.has(id)).slice(0,8);
  const selectedBooks = matchesByOwner.get(recipient);

  return (
    <div ref={inbox} data-reading={Boolean(activeThread)} className="inbox h-screen flex flex-col bg-[#F6F2E9] dark:bg-stone-950 text-stone-900 dark:text-stone-100 font-sans transition-colors overflow-hidden">
      {/* 1. Dedicated Full-Width Header (Clean & Uncrowded on Mobile & Desktop) */}
      <MobileBar title="Suhbatlar" />
      <header className="desktop-page-bar h-14 sm:h-16 px-3 sm:px-6 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800 flex items-center justify-between shrink-0 z-20">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <BackLink compact />
          <Link href="/" className="flex lg:hidden items-center gap-2 group focus:outline-none shrink-0" title="Kitto">
            <Logo showTagline={false} size={26} />
          </Link>

          <span className="hidden sm:inline lg:hidden text-stone-300 dark:text-stone-700">|</span>

          <Link
            href="/catalog"
            className="hidden sm:inline-flex lg:hidden items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-teal-600 dark:hover:text-teal-400 transition-colors shrink-0"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Katalog</span>
          </Link>
        </div>

        {/* Center: Title with live pulse */}
        <div className="chat-title flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="font-sans text-xs sm:text-base font-bold text-stone-900 dark:text-stone-100">
            Suhbatlar
          </span>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* New Chat Button */}
          <button
            onClick={openReaderSearch}
            className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 active:scale-95 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5"
            aria-label="Yangi suhbat" title="Yangi kitobxon bilan suhbat ochish"
          >
            <UserPlus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            <span className="hidden sm:inline">Yangi suhbat</span>
          </button>

          {/* Tablet theme control. Desktop uses the sidebar. */}
          <button
            onClick={toggleTheme}
            className="hidden sm:flex lg:hidden p-2 rounded-xl border border-stone-200/80 dark:border-stone-800 bg-white/80 dark:bg-stone-800/80 text-stone-600 dark:text-stone-300 hover:bg-stone-100 transition-colors shadow-2xs"
            title="Mavzuni almashtirish"
          >
            {isDark ? <Sun className="w-4 h-4 text-teal-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* 2. Main Two-Column Layout (Zero Squishing, Wide & Dignified) */}
      <div className="chat-layout flex-1 min-w-0 flex overflow-hidden">
        {/* Collapsible Sidebar for Desktop (>= 1024px) */}
        <div className={`chat-rail hidden lg:flex shrink-0 ${isSidebarCollapsed ? "" : "w-64"}`}>
          <Sidebar
            standalone
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          />
        </div>

        {/* Left Pane: Conversations List */}
        <div
          className={`w-full md:w-80 lg:w-96 flex flex-col bg-white dark:bg-stone-900 shrink-0 ${
            activeThread ? 'max-md:hidden md:flex' : 'flex'
          }`}
        >
          {/* List Header + Search */}
          <div className="chat-search p-3.5">
            <div className="thread-heading">
              <div><h2>Suhbatlar</h2></div>
              <div className="flex gap-1">
                <button className="new-reader" aria-label="Yangi suhbat" onClick={openReaderSearch}><UserPlus size={18}/></button>
                {conversations.length > 0 && <button aria-label="Suhbatlar menyusi" onClick={()=>menu.current?.showModal()}><Ellipsis size={21}/></button>}
              </div>
            </div>
            <dialog className="kit-actions" ref={menu} aria-label="Suhbatlar menyusi" onClick={e=>{if(e.target===e.currentTarget)menu.current?.close()}}>
              <div>
                <button className="tablet-new-chat" onClick={()=>{menu.current?.close();openReaderSearch()}}><UserPlus size={18}/>Yangi suhbat</button>
                <button className="danger" onClick={()=>{menu.current?.close();handleClearAllChatsConfirm()}}><Trash2 size={18}/>Barcha suhbatlarni tozalash</button>
                <button onClick={()=>menu.current?.close()}>Bekor qilish</button>
              </div>
            </dialog>
            <dialog className="kit-actions thread-menu" ref={threadMenu} aria-label="Suhbat amallari"
              onClose={()=>targetThread('')} onCancel={e=>{if(deleting)e.preventDefault()}}
              onClick={e=>{if(!deleting && e.target===e.currentTarget)threadMenu.current?.close()}}>
              {target && <div>
                <div className="actions-title">
                  <strong>{target.initiatorId===currentUserId ? target.ownerName : target.initiatorName}</strong>
                  <button disabled={deleting} aria-label="Yopish" onClick={()=>threadMenu.current?.close()}><X/></button>
                </div>
                {confirmDelete ? <>
                  <p>{target.bookCount > 1 ? target.bookCount + ' ta kitob bo‘yicha barcha xabarlar' : 'Bu suhbat va barcha xabarlar'} ikkala suhbatdosh uchun ham o‘chadi. Buni ortga qaytarib bo‘lmaydi.</p>
                  <button disabled={deleting} onClick={()=>threadMenu.current?.close()}><ArrowLeft/>Bekor qilish</button>
                  <button className="danger" disabled={deleting} onClick={removeThread}><Trash2/>{deleting?'O‘chirilmoqda…':'Ikkala tomon uchun o‘chirish'}</button>
                </> : <>
                  <button onClick={()=>{tools.pin(target.ids);threadMenu.current?.close()}}>
                    {pinned.includes(target.id)?<><PinOff/>Mahkamlashni bekor qilish</>:<><Pin/>Suhbatni mahkamlash</>}
                  </button>
                  {target.messages.some(m=>!m.isRead && m.senderId!==currentUserId) &&
                    <button onClick={()=>{target.ids.forEach(markAsRead);threadMenu.current?.close()}}><CheckCheck/>O‘qildi deb belgilash</button>}
                  <hr/>
                  <button className="danger" onClick={()=>askDelete(true)}><Trash2/>Suhbatni o‘chirish</button>
                </>}
              </div>}
            </dialog>
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-stone-400" />
              <input
                type="text"
                value={searchThreadsQuery}
                onChange={(e) => setSearchThreadsQuery(e.target.value)}
                aria-label="Suhbat qidirish" placeholder="Ism, kitob yoki xabar"
                className="w-full pl-8 pr-7 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
              {searchThreadsQuery && (
                <button
                  aria-label="Qidiruvni tozalash" onClick={() => setSearchThreadsQuery('')}
                  className="absolute right-2.5 top-2.5 text-stone-400 hover:text-stone-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="kit-thread-tabs" role="group" aria-label="Suhbat filtrlari">
            <button type="button" aria-pressed={threadFilter==='all'} onClick={()=>setThreadFilter('all')}>Barchasi <ThreadCount value={conversations.length}/></button>
            <button type="button" aria-pressed={threadFilter==='unread'} onClick={()=>setThreadFilter('unread')}>O‘qilmagan <ThreadCount value={conversations.filter(t=>t.messages?.some(m=>!m.isRead && m.senderId!==currentUserId)).length}/></button>
            <button type="button" aria-label="Mahkamlangan suhbatlar" title="Mahkamlangan suhbatlar" aria-pressed={threadFilter==='pinned'} onClick={()=>setThreadFilter('pinned')}><Pin size={16}/><ThreadCount value={conversations.filter(t=>pinned.includes(t.id)).length}/></button>
          </div>

          {/* Thread Items List */}
          <div className="thread-list flex-1 overflow-y-auto">
            <div data-scroll-content>
            {userThreads.length > 0 ? (
              userThreads.map((thread) => {
                const isSelected = thread.id === activeThreadId;
                const otherPartyName =
                  thread.initiatorId === currentUserId ? thread.ownerName : thread.initiatorName;
                const unread = thread.messages?.filter(m => !m.isRead && m.senderId !== currentUserId).length || 0;
                const isUnread = unread>0;
                const lastMsg =
                  thread.messages && thread.messages.length > 0
                    ? thread.messages[thread.messages.length - 1]
                    : null;

                return (
                  <div
                    key={thread.peer}
                    {...press(thread.id)}
                    aria-haspopup="dialog"
                    role="button" aria-current={isSelected ? "true" : undefined} tabIndex={0}
                    onKeyDown={event => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        event.currentTarget.click();
                      }
                    }}
                    onClick={() => {
                      setActiveThreadId(thread.id);
                      markAsRead(thread.id);
                    }}
                    className={`thread-press p-3.5 flex items-center gap-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'selected-thread'
                        : 'hover:bg-stone-50 dark:hover:bg-stone-800/50'
                    }`}
                  >
                    {/* User Avatar */}
                    <div className="relative shrink-0">
                      <ChatAvatar src={avatars[thread.ownerId === currentUserId ? thread.initiatorId : thread.ownerId]} name={otherPartyName || 'Kitobxon'} />
                      {isUnread && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-teal-500 border-2 border-white dark:border-stone-900" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h3 className="font-sans text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                          {otherPartyName || 'Kitobxon'}
                        </h3>
                        <span className="text-[10px] text-stone-400 shrink-0">
                          {pinned.includes(thread.id) && <Pin size={13} className="inline mr-1" aria-label="Mahkamlangan" />}
                          {thread.updatedAt
                            ? new Date(thread.updatedAt).toLocaleTimeString('uz-UZ', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : ''}
                        </span>
                      </div>

                      {/* Book name badge */}
                      <div className="text-[10px] font-semibold text-teal-700 dark:text-teal-400 truncate flex items-center gap-1 mb-0.5">
                        <BookOpen className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{thread.bookCount > 1 ? thread.bookCount + ' ta kitob' : thread.bookTitle}</span>
                      </div>

                      {/* Last message text */}
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                          {lastMsg?.text || thread.lastMessage || 'Yangi suhbat'}
                        </p>
                        {isUnread && (
                          <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-500 text-white shrink-0">
                            {unread>99?'99+':unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="thread-placeholder p-8 text-center text-stone-400">
                <div className="w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-600 flex items-center justify-center mx-auto mb-3">
                  <MessageSquare className="w-6 h-6 stroke-[1.8]" />
                </div>
                <p className="text-xs font-bold text-stone-700 dark:text-stone-300">
                  {searchThreadsQuery.trim() ? 'Suhbat topilmadi' : threadFilter==='pinned' ? 'Mahkamlangan suhbat yo‘q' : threadFilter==='unread' ? 'O‘qilmagan suhbatlar yo‘q' : 'Hozircha suhbatlar yo‘q'}
                </p>
                <p className="text-[11px] text-stone-500 mt-1 max-w-xs mx-auto leading-relaxed">
                  {searchThreadsQuery.trim() ? 'Boshqa so‘z bilan qidiring.' : threadFilter==='pinned' ? 'Suhbatni oching va yuqoridagi mahkamlash belgisini bosing.' : threadFilter==='unread' ? 'Barcha xabarlaringiz o‘qilgan.' : 'Kitob egasiga birinchi bo‘lib yozing.'}
                </p>
              </div>
            )}
            </div>
          </div>
        </div>

        {/* Right Pane: Telegram Interactive Chat Window */}
        <div
          className={`flex-1 min-w-0 flex flex-col bg-[#F6F2E9] dark:bg-stone-950 relative overflow-hidden ${
            !activeThread ? 'max-md:hidden md:flex' : 'flex'
          }`}
        >
          {activeThread ? (
            <React.Fragment key={activeThread.id}>
              {/* Telegram Top Bar */}
              <div className="conversation-head px-4 py-3 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800 flex items-center justify-between shrink-0 shadow-2xs z-10">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Back to list on mobile */}
                  <button
                    aria-label="Suhbatlarga qaytish" onClick={() => setActiveThreadId(null)}
                    className="md:hidden p-1.5 -ml-1 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-200 font-bold"
                    title="Orqaga"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>

                  <Link className="chat-peer" href={peerId ? `/user/${encodeURIComponent(peerId)}` : '/messages'}
                    aria-label={peerName + ' profilini ochish'}>
                    <ChatAvatar src={avatars[peerId || '']} name={peerName} />
                    <div className="min-w-0">
                      <h2 className="truncate">{peerName}</h2>
                      <p className="truncate">{activeThread.bookTitle}</p>
                    </div>
                  </Link>
                </div>

                <div className="conversation-actions">
                  <button aria-label="Xabarlardan izlash" aria-pressed={tools.query!==null}
                    onClick={()=>tools.search(tools.query===null?'':null)}><Search size={18}/></button>
                  <button aria-label={pinned.includes(activeThread.id)?'Mahkamlashni bekor qilish':'Suhbatni mahkamlash'}
                    aria-pressed={pinned.includes(activeThread.id)} onClick={()=>tools.pin(activeThread.ids)}>
                    {pinned.includes(activeThread.id)?<PinOff size={18}/>:<Pin size={18}/>}
                  </button>
                  <Link
                    aria-label="Kitobni ochish" href={`/book/${activeThread.bookId}`}
                    className="flex items-center gap-1.5 py-1.5 px-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 text-[11px] font-semibold text-stone-700 dark:text-stone-200 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                    <span className="hidden md:inline">Kitobni ochish</span>

                  </Link>
                </div>
              </div>

              {tools.query!==null && <div className="conversation-find">
                <input autoFocus type="search" aria-label="Suhbat ichida qidirish" placeholder="Xabarni izlash"
                  value={tools.query} onChange={e=>tools.search(e.target.value)}
                  onKeyDown={e=>{if(e.key==='Enter')tools.move(e.shiftKey?-1:1);if(e.key==='Escape')tools.search(null);}}/>
                <small aria-live="polite">{tools.count ? (tools.index+1)+' / '+tools.count : '0'}</small>
                <button disabled={!tools.count} aria-label="Oldingi natija" onClick={()=>tools.move(-1)}><ChevronUp size={18}/></button>
                <button disabled={!tools.count} aria-label="Keyingi natija" onClick={()=>tools.move(1)}><ChevronDown size={18}/></button>
                <button aria-label="Izlashni yopish" onClick={()=>tools.search(null)}><X size={18}/></button>
              </div>}
              <div className="chat-log flex-1 min-h-0 overflow-y-auto" role="log" aria-label="Xabarlar"
                onScroll={({currentTarget: el}) => { nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90; tools.setAway(!nearBottom.current); }}>
                <div data-scroll-content>
                {messages.map((msg, i) => {
                  const isMe = msg.senderId === currentUserId;

                  const quoted = msg.replyTo ? tools.byId.get(msg.replyTo) : undefined;
                  const source = activeThread.books.find(t=>t.id===msg.conversationId) || activeThread;
                  const previous = messages[i-1];
                  const date = msg.createdAt ? dayLabel(msg.createdAt) : '';
                  const newDay = date && (!previous || date !== dayLabel(previous.createdAt));
                  return <React.Fragment key={msg.id}>
                    {newDay && <div className="chat-day"><span>{date}</span></div>}
                    {activeThread.bookCount > 1 && previous?.conversationId !== msg.conversationId && (
                      <div className="chat-topic">
                        <Link href={'/book/' + encodeURIComponent(source.bookId)}><BookOpen size={15}/><span>{source.bookTitle}</span><ChevronRight size={14}/></Link>
                      </div>
                    )}
                    {msg.type === 'exchange_proposal' && msg.proposal ? (
                      <div id={'chat-msg-'+msg.id} tabIndex={-1} data-match={tools.current===msg.id} className="flex justify-center my-4">
                        <ExchangeProposalCard
                          proposal={msg.proposal}
                          messageId={msg.id}
                          senderId={msg.senderId}
                          senderName={msg.senderName}
                          currentUserId={currentUserId}
                          targetOwnerId={source.ownerId}
                          onAccept={handleAcceptProposal}
                          onDecline={handleDeclineProposal}
                          onComplete={handleCompleteProposal}
                          onOpenBookDetail={(bId) => router.push(`/book/${bId}`)}
                        />
                      </div>
                    ) : (
                    <div className={`chat-row flex ${isMe ? 'justify-end' : 'justify-start'}`} data-mine={isMe} id={'chat-msg-'+msg.id} tabIndex={-1} data-match={tools.current===msg.id}>
                      <button className="message-more" aria-expanded={tools.actions===msg.id} aria-label="Xabar amallari"
                        onClick={()=>tools.setActions(tools.actions===msg.id?'':msg.id)}><Ellipsis size={18}/></button>
                      <div
                        className={`max-w-[85%] sm:max-w-md px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-xs relative ${
                          isMe
                            ? 'bg-teal-600 text-white rounded-tr-xs'
                            : 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 border border-stone-200/90 dark:border-stone-800 rounded-tl-xs'
                        }`}
                      >
                        {quoted && <button className="message-quote" onClick={()=>tools.jump(quoted.id)}>
                          <b>{quoted.senderId===currentUserId?'Siz':activeThread.ownerId===currentUserId?activeThread.initiatorName:activeThread.ownerName}</b>
                          <span>{quoted.text}</span>
                        </button>}
                        <p className="message-body whitespace-pre-wrap select-text">{msg.text}</p>
                        <div
                          className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${
                            isMe ? 'text-teal-100/90' : 'text-stone-400'
                          }`}
                        >
                          {msg.editedAt && <span>Tahrirlangan</span>}<span>{msg.createdAt && Number.isFinite(Date.parse(msg.createdAt)) ? clock.format(new Date(msg.createdAt)) : ''}</span>
                          {isMe &&
                            (msg.isRead ? (
                              <CheckCheck className="w-3.5 h-3.5 text-cyan-200 stroke-[2.5]" />
                            ) : (
                              <Check className="w-3.5 h-3.5 text-teal-200 stroke-[2.5]" />
                            ))}
                        </div>
                      </div>
                    </div>
                  )}{tools.actions===msg.id && <div ref={actionsRef} className="message-options" data-mine={isMe}>
                    <button onClick={()=>{setEdit(null);tools.setReply(msg.id);tools.setActions('');tools.composer.current?.focus();}}><Reply size={16}/>Javob</button>
                    <button onClick={()=>tools.copy(msg.text)}><Copy size={16}/>Nusxalash</button>
                    {isMe && !msg.proposal && <>
                      <button disabled={changing} onClick={()=>{tools.setReply('');tools.setActions('');setEdit({id:msg.id,text:msg.text});tools.composer.current?.focus();}}><Pencil size={15}/>Tahrirlash</button>
                      <button disabled={changing} onClick={()=>void change(msg.id,null)}><Trash2 size={15}/>O‘chirish</button>
                    </>}
                  </div>}</React.Fragment>;
                })}

                <div ref={messagesEndRef} />
                </div>
              </div>

              {activeThread.bookCount > 1 && messages[messages.length-1]?.conversationId !== activeThread.id && !tools.reply && !edit && (
                <div className="chat-topic"><Link href={'/book/' + encodeURIComponent(activeThread.bookId)}>
                  <BookOpen size={15}/><span>{activeThread.bookTitle}</span><ChevronRight size={14}/>
                </Link></div>
              )}
              {tools.away && <button className="to-latest" onClick={()=>messagesEndRef.current?.scrollIntoView({block:'nearest'})}><ArrowDown size={16}/>Oxirgi xabar</button>}
              {tools.reply && <div className="reply-preview">
                <Reply size={17}/><span>{tools.reply.text}</span>
                <button aria-label="Javobni bekor qilish" onClick={()=>tools.setReply('')}><X size={18}/></button>
              </div>}
              {edit && <div className="reply-preview">
                <Pencil size={16}/><span>Xabarni tahrirlash</span>
                <button aria-label="Tahrirni bekor qilish" onClick={()=>setEdit(null)}><X size={18}/></button>
              </div>}

              {/* Message Input Form */}
              <form
                onSubmit={handleSendMessage}
                className="p-3 sm:p-4 bg-white dark:bg-stone-900 border-t border-stone-200/80 dark:border-stone-800 flex items-center gap-2"
              >
                <textarea
                  ref={tools.composer} rows={1}
                  value={inputText}
                  maxLength={4096} disabled={changing}
                  onChange={(e) => edit ? setEdit({...edit,text:e.target.value}) : tools.draft(e.target.value)}
                  onKeyDown={e=>{
                    if(e.key==='Escape') { setEdit(null);tools.setReply(''); }
                    if(e.key==='Enter' && !e.shiftKey && !e.nativeEvent.isComposing && !matchMedia('(pointer: coarse)').matches){
                      e.preventDefault();handleSendMessage();
                    }
                  }}
                  aria-label="Xabar yozing" placeholder="Xabar yozing..."
                  className="flex-1 min-w-0 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 transition-all"
                />
                <button
                  type="submit"
                  disabled={changing || !inputText.trim()}
                  className="p-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 active:scale-95 text-white transition-all disabled:opacity-40 shadow-xs shrink-0"
                  title={edit?'Saqlash':'Yuborish'}
                >
                  {edit?<Check size={18}/>:<Send className="w-4 h-4" />}
                </button>
              </form>
            </React.Fragment>
          ) : (
            <div className="chat-empty flex-1 flex flex-col items-center justify-center p-8 text-center text-stone-400">
              <div className="chat-art" aria-hidden="true">
                <BookOpen size={72} strokeWidth={1.5} />
                <MessageSquare size={64} strokeWidth={1.5} />
              </div>
              <h3 className="font-sans text-lg font-bold text-stone-800 dark:text-stone-200">
                {userThreads.length ? 'Suhbatni tanlang' : 'Yangi suhbat'}
              </h3>
              <p className="text-xs text-stone-500 max-w-sm mt-1 mb-5 leading-relaxed">
                {userThreads.length ? 'Ro‘yxatdan suhbatni tanlang yoki yangi suhbat boshlang.' : 'Kitobxonni toping va kitob haqida yozing.'}
              </p>
              <button className="start-thread" onClick={openReaderSearch}><UserPlus size={18}/> Yangi suhbat</button>
            </div>
          )}
        </div>
      </div>

      {/* New Chat Search Modal */}
      {layer.visible && (
        <div {...layer.props} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="picker-title">
              {selectedBooks && <button aria-label="Orqaga" onClick={()=>setRecipient('')}><ArrowLeft size={20}/></button>}
              <h3>{selectedBooks ? selectedBooks[0].ownerName : 'Yangi suhbat'}</h3>
              <button aria-label="Yopish" onClick={()=>setIsNewChatModalOpen(false)}><X size={20}/></button>
            </div>
            {!selectedBooks && <label className="picker-search">
              <Search size={18}/>
              <input type="search" value={newChatSearch} onChange={e=>setNewChatSearch(e.target.value)}
                aria-label="Kitobxon ismi" placeholder="Ism yoki familiya" autoFocus/>
            </label>}
            <div className="reader-results overflow-y-auto p-2">
              {selectedBooks ? <>
                <p>Qaysi kitob haqida yozmoqchisiz?</p>
                {selectedBooks.map(book=><button key={book.id} onClick={()=>handleStartNewChatWithBook(book)}>
                  <BookOpen size={18}/><span>{book.title}<small>{book.author}</small></span><MessageSquare size={17}/>
                </button>)}
              </> : <>
                {!words.length && contacts.length > 0 && <h4>Oxirgi suhbatlar</h4>}
                {contacts.map(([id, thread])=>{
                  const name = (thread.ownerId===id ? thread.ownerName : thread.initiatorName) || 'Kitobxon';
                  return <button key={id} onClick={()=>{
                    setActiveThreadId(thread.id);
                    markAsRead(thread.id);
                    setIsNewChatModalOpen(false);
                  }}>
                    <ChatAvatar src={avatars[id]} name={name}/>
                    <span>{name}<small>{thread.bookCount > 1 ? thread.bookCount + ' ta kitob' : thread.bookTitle}</small></span>
                    <MessageSquare size={17}/>
                  </button>;
                })}
                {!contacts.length && !readers.length && words.length > 0 && <p role="status">Kitobxon topilmadi</p>}
                {readers.map(([id, books]) => (
                  <button key={id} onClick={()=>setRecipient(id)}>
                    <ChatAvatar src={avatars[id]} name={books[0].ownerName}/>
                    <span>{books[0].ownerName}<small>{books.length} ta faol kitob</small></span>
                    <ChevronRight size={18}/>
                  </button>
                ))}
              </>}
            </div>
          </div>
        </div>
      )}

      {/* Mobile App Bottom Nav (visible on mobile when browsing chat list) */}
      {!activeThread && (
        <div className="sm:hidden">
          <BottomNav />
        </div>
      )}
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F2E9] dark:bg-stone-950 flex items-center justify-center">
          <div className="animate-pulse font-sans text-sm text-stone-600 font-bold">
            Xabarlar yuklanmoqda...
          </div>
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
