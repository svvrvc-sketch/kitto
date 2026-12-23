'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { ArrowRight, BookOpen, Search, MessagesSquare, ArrowLeftRight, ChevronDown } from 'lucide-react';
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
    <div className="min-h-screen bg-[#FAF9F5] dark:bg-stone-950 text-stone-900 dark:text-stone-100 flex flex-col font-sans transition-colors duration-200">
      {/* 1. Global Uniform Header */}
      <Header />

      <main className="flex-1">
        <section className="mx-auto max-w-7xl grid md:grid-cols-2 items-center gap-4 px-5 sm:px-6 py-10 lg:py-16">
          <div className="text-center md:text-left">
            <div className="inline-flex gap-2 items-center text-sm font-semibold text-amber-800 dark:text-amber-300">
              <BookOpen size={18}/> Bepul kitob almashish
            </div>
            <h1 className="mt-5 font-serif tracking-[-.05em] text-[clamp(2.6rem,6vw,5.4rem)] leading-[1.03] text-[#153f36] dark:text-stone-50">
              Kitobingizga<br/> <em className="mr-[.12em] text-[#bd501d] dark:text-amber-400">yangi hayot</em> bering
            </h1>
            <p className="my-6 max-w-md mx-auto md:mx-0 text-stone-600 dark:text-stone-300 leading-relaxed lg:text-lg">
              O‘qib bo‘lgan kitobingizni boshqa kitobxonga bering. Evaziga o‘zingiz izlagan asarni toping.
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-xs lg:text-sm font-semibold">
              <Link href="/catalog" id="landing-hero-catalog-btn" className="flex items-center gap-2 rounded-full px-3 lg:px-5 py-4 bg-[#15483d] text-white hover:bg-[#226658] dark:bg-emerald-800">
                Katalogga o‘tish <ArrowRight size={17}/>
              </Link>
              <button id="landing-hero-google-btn" onClick={handleGoogleAction} className="rounded-full px-3 lg:px-5 py-4 border border-stone-300 dark:border-stone-700 hover:border-amber-600">
                {isAuthenticated ? 'Kabinetim' : 'Google orqali kirish'}
              </button>
            </div>
          </div>
          <Image src="/mutolaa.svg" width={600} height={470} priority alt="" className="w-full max-w-sm md:max-w-none mx-auto"/>
        </section>
        <section className="bg-[#e9efe6] dark:bg-[#142921] py-12 lg:py-16">
          <div className="mx-auto max-w-7xl px-5 sm:px-6">
            <div className="flex flex-wrap gap-3 items-center justify-between mb-8">
              <h2 className="font-serif text-4xl tracking-tight">Kitto qanday ishlaydi?</h2>
              <Link href="/how-it-works" className="flex items-center gap-2 text-sm font-semibold hover:underline">Batafsil <ArrowRight size={16}/></Link>
            </div>
            <ol className="grid md:grid-cols-3 gap-5">
              {[
                {icon: Search, title: 'Kitob toping', body: 'Katalogdan sizga yoqqan asarni tanlang. Kitob holati va egasining hududini tekshiring.'},
                {icon: MessagesSquare, title: 'Kelishib oling', body: 'Kitob egasiga yozing. Kitobni vaqtincha o‘qish yoki butunlay almashtirishni kelishib oling.'},
                {icon: ArrowLeftRight, title: 'Kitob almashing', body: 'Uchrashuv uchun qulay jamoat joyini tanlang va kitoblarni almashing.'},
              ].map(({icon: Icon, title, body}, i) => (
                <li key={title} className="rounded-2xl bg-[#fffdf7] dark:bg-stone-900 p-6">
                  <div className="flex items-center justify-between">
                    <Icon size={27} className="text-[#246254] dark:text-emerald-300"/>
                    <span className="font-serif italic text-2xl text-[#ae5329] dark:text-amber-300">0{i+1}</span>
                  </div>
                  <h3 className="text-xl font-semibold mt-5 mb-2">{title}</h3>
                  <p className="leading-relaxed text-stone-600 dark:text-stone-300">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section className="max-w-3xl mx-auto px-5 py-16">
          <h2 className="font-serif text-4xl mb-6 tracking-tight">Ko‘p so‘raladigan savollar</h2>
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
