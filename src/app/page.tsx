'use client';

import { faqs } from '@/faq';
import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { ArrowRight, BookPlus, Bookmark, MessageCircle, Compass, Search, MessagesSquare, ArrowLeftRight, ChevronDown } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { BottomNav } from '@/components/BottomNav';
import { useAuth } from '@/context/AuthContext';

export default function LandingPage() {
  const router = useRouter();
  const { isAuthenticated, loginWithGoogle, openAuthModal } = useAuth();

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const handleGoogleAction = async () => {
    if (isAuthenticated) {
      router.push('/cabinet');
    } else {
      try {
        await loginWithGoogle();
      } catch {
        openAuthModal('Google orqali kirishda xatolik yuz berdi');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F2E9] dark:bg-stone-950 text-slate-900 dark:text-stone-100 flex flex-col font-sans transition-colors duration-200">
      {/* 1. Global Uniform Header */}
      <Header />

      <main className="welcome w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 lg:py-7 flex-1">
        <section className="relative overflow-hidden rounded-[28px] welcome-banner text-white grid md:grid-cols-[1.25fr_1fr] items-center">
          <div className="p-5 md:p-9 lg:p-14 z-10">
            <div className="inline-flex gap-2 items-center text-xs font-bold bg-white/15 rounded-full py-2 px-3">
              <ArrowLeftRight size={16}/> Bepul kitob almashish
            </div>
            <h1 className="mt-5 font-extrabold tracking-[-.045em] text-[clamp(1.5rem,7.5vw,2.5rem)] md:text-[clamp(2rem,4.65vw,4rem)] leading-[1.09]">
              Bir kitob bering.<br/> <em>Yangi asar o‘qing.</em>
            </h1>
            <p className="mt-4 mb-6 max-w-md text-sm sm:text-base leading-relaxed">
              Kitobingizni almashtiring, vaqtincha o‘qishga bering yoki hadya qiling.
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold">
              <Link href="/catalog" id="landing-hero-catalog-btn" className="flex items-center gap-2 rounded-2xl px-4 py-4 bg-white text-[#204632] hover:bg-cyan-50">
                Katalogga o‘tish <ArrowRight size={17}/>
              </Link>
              <button id="landing-hero-google-btn" onClick={handleGoogleAction} className="rounded-2xl px-4 py-4 bg-[#142c23]/40 hover:bg-[#142c23]/60">
                {isAuthenticated ? 'Kabinetim' : 'Kirish'}
              </button>
            </div>
          </div>
          <Image src="/mutolaa.svg" width={600} height={470} priority alt="" className="w-[64%] max-w-[240px] md:max-w-[500px] md:w-full mx-auto mb-3 md:mb-0"/>
        </section>
        <section className="kit-actions-section" aria-labelledby="home-actions-title">
          <div className="kit-section-heading">
            <div><p className="kit-eyebrow">Kutubxonangiz</p><h2 id="home-actions-title">Nima qilamiz?</h2></div>
            <Link href="/cabinet" className="kit-text-link">Kabinet <ArrowRight size={16}/></Link>
          </div>
          <nav aria-label="Tezkor amallar" className="kit-quick-actions">
            {[
              {icon: Compass, href:'/catalog', title:'Kitob topish', detail:'Katalogni ko‘rish'},
              {icon: BookPlus, href:'/add-book', title:'Kitob joylash', detail:'Yangi e’lon berish'},
              {icon: Bookmark, href:'/wishlist', title:'Istaklarim', detail:'Saqlangan kitoblar'},
              {icon: MessageCircle, href:'/messages', title:'Suhbatlar', detail:'Kelishuv va xabarlar'},
            ].map(({icon: Icon, href, title, detail}) => (
              <Link key={href} href={href} className="kit-action-tile">
                <span className="kit-action-icon"><Icon size={22}/></span>
                <span className="kit-action-copy"><strong>{title}</strong><small>{detail}</small></span>
                <ArrowRight size={17} className="kit-action-arrow"/>
              </Link>
            ))}
          </nav>
        </section>
        <section className="kit-how py-10 lg:py-14">
          <div>
            <div className="flex flex-wrap gap-3 items-center justify-between mb-8">
              <h2 className="font-bold text-2xl sm:text-3xl tracking-tight">Kitto qanday ishlaydi?</h2>
              <Link href="/how-it-works" className="flex items-center gap-2 text-sm font-semibold hover:underline">Batafsil <ArrowRight size={16}/></Link>
            </div>
            <ol className="grid md:grid-cols-3 gap-5">
              {[
                {icon: Search, title: 'Kitob toping', body: 'Kitobning holati va qayerdaligini ko‘ring.'},
                {icon: MessagesSquare, title: 'Kelishib oling', body: 'Kitob egasiga yozib, almashish shartlarini kelishing.'},
                {icon: ArrowLeftRight, title: 'Kitob almashing', body: 'Jamoat joyida uchrashib, kitoblarni almashing.'},
              ].map(({icon: Icon, title, body}, i) => (
                <li key={title} className="rounded-2xl bg-white shadow-sm dark:bg-stone-900 p-6">
                  <div className="flex items-center justify-between">
                    <Icon size={27} className="text-teal-700 dark:text-emerald-300"/>
                    <span className="font-bold text-xl text-slate-400">0{i+1}</span>
                  </div>
                  <h3 className="text-xl font-semibold mt-5 mb-2">{title}</h3>
                  <p className="leading-relaxed text-stone-600 dark:text-stone-300">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section className="bg-white dark:bg-stone-900 rounded-3xl p-6 sm:p-10 mb-16">
          <h2 className="font-bold text-2xl sm:text-3xl mb-6 tracking-tight">Ko‘p so‘raladigan savollar</h2>
          {faqs.slice(0, 3).map(({ q, a }, i) => (
            <div key={q} className="border-b border-stone-300 dark:border-stone-700">
              <button aria-controls={`home-answer-${i}`} aria-expanded={openFaqIndex === i} onClick={() => setOpenFaqIndex(openFaqIndex === i ? null : i)}
                className="w-full flex justify-between items-center gap-4 text-left py-5 font-semibold">
                {q}<ChevronDown className={openFaqIndex === i ? 'transition-transform rotate-180 shrink-0' : 'transition-transform shrink-0'} size={20}/>
              </button>
              <div className="faq-panel" id={`home-answer-${i}`} aria-hidden={openFaqIndex !== i}>
                <div><p className="pb-5 leading-relaxed text-stone-600 dark:text-stone-300">{a}</p></div>
              </div>
            </div>
          ))}
          <div className="flex justify-center gap-6 mt-10 font-semibold underline underline-offset-4">
            <Link href="/about">Kitto haqida</Link>
            <Link href="/faq">Barcha savollar</Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <Footer />

      {/* Mobile App-style Bottom Navigation Dock */}
      <BottomNav />
    </div>
  );
}
