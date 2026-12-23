'use client';
import Link from 'next/link';
import { BookOpen, ArrowRight, ArrowLeftRight, Gift, Search, Clock } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

const modes = [
 {icon: ArrowLeftRight, title: 'Almashish', desc: 'O‘qigan kitobingizga yangi asar toping.'},
 {icon: Clock, title: 'Mutolaa', desc: 'Kitobni kelishilgan muddatga oling.'},
 {icon: Gift, title: 'Hadya', desc: 'Kitobingizni boshqa kitobxonga ulashing.'},
];

export default function LandingPage() {
 const {isAuthenticated, loginWithGoogle, openAuthModal} = useAuth();
 const router = useRouter();
 async function join() {
  if(isAuthenticated) { router.push('/catalog'); return; }
  try { await loginWithGoogle(); } catch { openAuthModal('Kirishda xatolik yuz berdi'); }
 }
 return (
 <div className="min-h-screen flex flex-col bg-[#f5f7f2] text-[#163b2b] dark:bg-stone-950 dark:text-stone-100">
 <Header />
 <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-12">
 <section className="relative overflow-hidden rounded-[32px] bg-[#123e2e] text-white grid lg:grid-cols-2 gap-8 p-7 sm:p-14 lg:p-20 items-center">
 <div className="relative z-10">
 <p className="text-xs uppercase tracking-[.25em] text-[#c5e5a5] font-semibold mb-6">Kitto / Kitobxonlar makoni</p>
 <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.08]">Har bir kitobga<br/><span className="text-[#d4eea9]">yangi hayot.</span></h1>
 <p className="mt-6 text-base sm:text-lg text-white/80 max-w-md">Sevimli asaringizni toping, o‘qigan kitoblaringizni almashing va mutolaa zavqini ulashing.</p>
 <div className="mt-8 flex flex-wrap gap-3">
 <Link href="/catalog" className="inline-flex items-center gap-3 rounded-full bg-[#d4eea9] text-[#123e2e] px-6 py-4 font-bold">Kitoblarni ko‘rish <ArrowRight size={18}/></Link>
 <button onClick={join} className="rounded-full border border-white/40 px-6 py-4 font-semibold hover:bg-white/10">{isAuthenticated ? 'Kabinetim' : 'Hamjamiyatga qo‘shilish'}</button>
 </div></div>
 <div aria-hidden="true" className="relative min-h-[240px] sm:min-h-[330px] flex items-center justify-center">
 <div className="absolute w-64 h-64 rounded-full bg-[#b6dc91]/20 blur-3xl"/>
 <div className="w-32 sm:w-44 aspect-[3/4] rounded-r-xl bg-[#e5c78d] text-[#123e2e] p-5 shadow-2xl -rotate-12 translate-x-4 flex flex-col justify-between border-l-8 border-[#b99b65]"><BookOpen size={30}/><span className="font-serif text-2xl">O‘qi.</span></div>
 <div className="w-32 sm:w-44 aspect-[3/4] rounded-r-xl bg-[#c9e5ac] text-[#123e2e] p-5 shadow-2xl rotate-12 -translate-x-3 translate-y-8 flex flex-col justify-between border-l-8 border-[#93b97a]"><ArrowLeftRight size={30}/><span className="font-serif text-2xl">Ulashing.</span></div>
 </div>
 </section>
 <Link href="/catalog" className="mt-6 flex items-center gap-4 rounded-2xl bg-white dark:bg-stone-900 border border-[#dce5d9] dark:border-stone-800 p-5 hover:border-green-600"><Search size={22}/><span className="flex-1 text-stone-500 dark:text-stone-300">Kitob nomi yoki muallifini qidiring</span><ArrowRight size={20}/></Link>
 <section className="py-12">
 <p className="text-xs uppercase tracking-widest font-semibold text-green-700 dark:text-green-400">Imkoniyatlar</p>
 <h2 className="text-3xl font-bold tracking-tight mt-2 mb-6">Kitoblar bilan yangi tanishuv</h2>
 <div className="grid sm:grid-cols-3 gap-4">{modes.map(({icon:Icon,title,desc})=><Link key={title} href="/catalog" className="rounded-3xl bg-white dark:bg-stone-900 border border-[#dce5d9] dark:border-stone-800 p-6 hover:shadow-lg transition-shadow"><div className="w-12 h-12 rounded-2xl bg-[#e3efd9] text-[#24543a] grid place-items-center mb-5"><Icon size={24}/></div><h3 className="text-xl font-bold">{title}</h3><p className="text-sm text-stone-600 dark:text-stone-300 mt-2">{desc}</p><ArrowRight className="mt-5" size={18}/></Link>)}</div>
 </section>
 <section className="rounded-3xl border border-[#dce5d9] dark:border-stone-800 p-7 sm:p-10 flex flex-wrap items-center justify-between gap-5"><div><h2 className="text-2xl font-bold">Javoningizda o‘qilgan kitob bormi?</h2><p className="mt-2 text-stone-600 dark:text-stone-300">Uni Kitto katalogiga joylashtiring.</p></div><Link href="/catalog" className="rounded-full bg-[#24543a] text-white px-6 py-3 font-semibold">Katalogga o‘tish</Link></section>
 </main><Footer />
 </div>
 );
}
