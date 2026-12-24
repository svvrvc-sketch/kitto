'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, MessageSquare, Repeat, ShieldCheck, Sparkles } from 'lucide-react';
import { Header } from '@/components/Header';
import { BottomNav } from '@/components/BottomNav';

export default function HowItWorksPage() {
  const steps = [
    {
      num: '01',
      title: 'Kitobingizni javonga joylang',
      desc: 'Muqovani suratga oling. Kitob nomi, muallifi va holatini yozing.',
      icon: BookOpen,
      badge: 'E’lon',
    },
    {
      num: '02',
      title: 'Kitobxonlar bilan kelishing',
      desc: 'Kitob egasiga yozing. Qachon va qayerda uchrashishni kelishing.',
      icon: MessageSquare,
      badge: 'Suhbat',
    },
    {
      num: '03',
      title: 'Kitobni qabul qiling',
      desc: 'Jamoat joyida uchrashing. Kitobni olgach, suhbatda tasdiqlang.',
      icon: ShieldCheck,
      badge: 'Uchrashuv',
    },
    {
      num: '04',
      title: 'Kitobni o‘qing',
      desc: 'Vaqtincha olgan kitobingizni kelishilgan kunda qaytaring. Doimiy almashgan kitobingiz sizda qoladi.',
      icon: Repeat,
      badge: 'Mutolaa',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F2E9] dark:bg-stone-950 text-stone-900 dark:text-stone-100 flex flex-col font-sans">
      <Header />

      <main className="guide flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Breadcrumbs */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/catalog"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Katalogga qaytish</span>
          </Link>
          <Link
            href="/cabinet?tab=guide"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 hover:text-amber-700 transition-colors"
          >
            <span>Kabinet ichida ko‘rish &rarr;</span>
          </Link>
        </div>

        {/* Hero Header */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Oddiy, tez va bepul</span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100 mb-4">
            Kitto qanday ishlaydi?
          </h1>
          <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
            Kitob almashish uchun to‘rt qadam.
          </p>
        </div>

        {/* 4 Interactive Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="relative p-6 sm:p-8 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 shadow-sm hover:shadow-md hover:border-amber-500/50 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-extrabold text-2xl sm:text-3xl text-amber-600/30 group-hover:text-amber-600 transition-colors">
                      {step.num}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                      {step.badge}
                    </span>
                  </div>

                  <div className="w-12 h-12 rounded-2xl bg-amber-600 text-white flex items-center justify-center mb-4 shadow-xs">
                    <Icon className="w-6 h-6 stroke-[2]" />
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100 mb-2">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Call */}
        <div className="text-center py-6">
          <Link
            href="/add-book"
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-bold text-sm shadow-md transition-all"
          >
            <span>Kitob joylash</span>
            <span>&rarr;</span>
          </Link>
        </div>
      </main>

      {/* Mobile App Bottom Nav */}
      <BottomNav />
    </div>
  );
}
