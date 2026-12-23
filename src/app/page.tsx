'use client';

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

  const faqs = [
    {
      q: 'Kitto xizmatidan foydalanish bepulmi?',
      a: 'Ha. Ro‘yxatdan o‘tish, kitob joylash, yozishish va kitob almashish bepul.',
    },
    {
      q: 'Doimiy almashuv bilan Vaqtincha mutolaaning qanday farqi bor?',
      a: 'Doimiy almashuvda kitoblar abadiy o‘rin almashadi (siz o‘z kitobingizni berasiz va boshqasini olasiz). Vaqtincha mutolaada esa kitob kelishilgan muddatga (masalan, 14 kunga) o‘qishga beriladi va o‘qib bo‘lingach o‘z egasiga qaytariladi.',
    },
    {
      q: 'Agar kimdir kitobimni qaytarmasa nima bo‘ladi?',
      a: 'Avval kitobxonga yozib, kelishilgan muddatni eslating. Javob olmasangiz, yozishmalarni saqlang va yordam so‘rab Kitto jamoasiga murojaat qiling.',
    },
    {
      q: 'Kitto butun O‘zbekiston bo‘ylab ishlaydimi?',
      a: 'Ha! Kitto butun O‘zbekiston bo‘ylab — barcha viloyatlar va shaharlarda to‘liq faoliyat yuritadi. Har bir kitobxon o‘z hududidan kitob joylashi, o‘ziga yaqin kitobxonlarni topishi va mutlaqo bepul almashishi mumkin.',
    },
    {
      q: 'Kitob holatini qanday to‘g‘ri baholash kerak?',
      a: 'Platformamizda 3 xil holat mavjud: "Yangi" — umuman o‘qilmagan yoki do‘kondan olingandek yangi; "A’lo" — o‘qilgan, lekin sahifalarida dog‘ yoki yirtiqlar yo‘q; "Yaxshi" — biroz eskirgan yoki xatcho‘p izlari bor, lekin mutolaa uchun to‘liq yaroqli.',
    },
    {
      q: 'Nega telefon raqam kiritish majburiy?',
      a: 'Xavfsizlik va mas’uliyatni ta’minlash maqsadida har bir a’zodan haqiqiy O‘zbekiston telefon raqami so‘raladi. Bu kitob egalari bilan uchrashuv vaqtida tezkor aloqa o‘rnatishga xizmat qiladi.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#f1f5f9] dark:bg-stone-950 text-slate-900 dark:text-stone-100 flex flex-col font-sans transition-colors duration-200">
      {/* 1. Global Uniform Header */}
      <Header />

      <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 lg:py-7 flex-1">
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#005f94] via-[#007e95] to-[#06cfb4] text-white grid md:grid-cols-[1.25fr_1fr] items-center">
          <div className="p-5 md:p-9 lg:p-14 z-10">
            <div className="inline-flex gap-2 items-center text-xs font-bold bg-white/15 rounded-full py-2 px-3">
              <ArrowLeftRight size={16}/> Bepul kitob almashish
            </div>
            <h1 className="mt-5 font-extrabold tracking-[-.045em] text-[clamp(1.5rem,7.5vw,2.5rem)] md:text-[clamp(2rem,4.65vw,4rem)] leading-[1.09]">
              Kitob almashing.<br/> Yangi asar toping.
            </h1>
            <p className="mt-4 mb-6 max-w-md text-sm sm:text-base leading-relaxed">
              O‘qib bo‘lgan kitobingizni ulashing va boshqa kitobxonlardan sevimli asaringizni toping.
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold">
              <Link href="/catalog" id="landing-hero-catalog-btn" className="flex items-center gap-2 rounded-2xl px-4 py-4 bg-white text-[#006882] hover:bg-cyan-50">
                Katalogga o‘tish <ArrowRight size={17}/>
              </Link>
              <button id="landing-hero-google-btn" onClick={handleGoogleAction} className="rounded-2xl px-4 py-4 bg-[#003f63]/40 hover:bg-[#003f63]/60">
                {isAuthenticated ? 'Kabinetim' : 'Kirish'}
              </button>
            </div>
          </div>
          <Image src="/exchange.svg" width={500} height={380} priority alt="" className="w-[64%] max-w-[240px] md:max-w-[500px] md:w-full mx-auto mb-3 md:mb-0"/>
        </section>
        <nav aria-label="Tezkor amallar" className="grid grid-cols-4 gap-2 sm:gap-4 mt-4">
          {[
            {icon: Compass, href:'/catalog', title:'Katalog', color:'bg-cyan-50 text-cyan-700'},
            {icon: BookPlus, href:'/add-book', title:'Joylash', color:'bg-teal-50 text-teal-700'},
            {icon: Bookmark, href:'/cabinet?tab=wishlist', title:'Istaklar', color:'bg-indigo-50 text-indigo-600'},
            {icon: MessageCircle, href:'/messages', title:'Chatlar', color:'bg-blue-50 text-blue-600'},
          ].map(({icon: Icon, href, title, color}) => (
            <Link key={href} href={href} className="flex flex-col md:flex-row items-center gap-2 lg:gap-4 bg-white dark:bg-slate-900 rounded-2xl py-4 md:p-5 shadow-sm hover:shadow-md transition-shadow text-[11px] sm:text-base font-bold">
              <span className={'p-2.5 sm:p-3 rounded-2xl '+color}><Icon size={23}/></span>
              {title}<ArrowRight size={18} className="hidden lg:block ml-auto text-slate-400"/>
            </Link>
          ))}
        </nav>
        <section className="py-10 lg:py-14">
          <div>
            <div className="flex flex-wrap gap-3 items-center justify-between mb-8">
              <h2 className="font-bold text-2xl sm:text-3xl tracking-tight">Kitto qanday ishlaydi?</h2>
              <Link href="/how-it-works" className="flex items-center gap-2 text-sm font-semibold hover:underline">Batafsil <ArrowRight size={16}/></Link>
            </div>
            <ol className="grid md:grid-cols-3 gap-5">
              {[
                {icon: Search, title: 'Kitob toping', body: 'Katalogdan sizga yoqqan asarni tanlang. Kitob holati va egasining hududini tekshiring.'},
                {icon: MessagesSquare, title: 'Kelishib oling', body: 'Kitob egasiga yozing. Kitobni vaqtincha o‘qish yoki butunlay almashtirishni kelishib oling.'},
                {icon: ArrowLeftRight, title: 'Kitob almashing', body: 'Uchrashuv uchun qulay jamoat joyini tanlang va kitoblarni almashing.'},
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
          {faqs.map(({ q, a }, i) => (
            <div key={q} className="border-b border-stone-300 dark:border-stone-700">
              <button aria-expanded={openFaqIndex === i} onClick={() => setOpenFaqIndex(openFaqIndex === i ? null : i)}
                className="w-full flex justify-between items-center gap-4 text-left py-5 font-semibold">
                {q}<ChevronDown className={openFaqIndex === i ? 'rotate-180 shrink-0' : 'shrink-0'} size={20}/>
              </button>
              {openFaqIndex === i && <p className="pb-5 leading-relaxed text-stone-600 dark:text-stone-300">{a}</p>}
            </div>
          ))}
          <div className="flex justify-center gap-6 mt-10 font-semibold underline underline-offset-4">
            <Link href="/about">Kitto haqida</Link>
            <Link href="/catalog">Katalogga o‘tish</Link>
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
