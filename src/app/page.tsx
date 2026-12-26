'use client';

import {Discover} from '@/components/Hub'
import { Sections } from '@/components/Sections';
import { faqs } from '@/faq';
import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header'
import {MarketBanner} from '@/components/Market'
import { ArrowRight, Search, MessagesSquare, ArrowLeftRight, ChevronDown } from 'lucide-react';

import { Footer } from '@/components/Footer';
import { BottomNav } from '@/components/BottomNav';
export default function LandingPage() {


  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#F6F2E9] dark:bg-stone-950 text-slate-900 dark:text-stone-100 flex flex-col font-sans transition-colors duration-200">
      {/* 1. Global Uniform Header */}
      <Header showSearch />

      <main className="market welcome w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 lg:py-7 flex-1">
        <MarketBanner/>
        <Sections />
        <Discover/>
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
