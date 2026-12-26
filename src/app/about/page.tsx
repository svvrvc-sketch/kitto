'use client';

import { KittoImage } from '@/components/KittoImage';
import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Heart, Users, Globe2 } from 'lucide-react';
import { Header } from '@/components/Header';
import { BottomNav } from '@/components/BottomNav';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#F6F2E9] dark:bg-stone-950 text-stone-900 dark:text-stone-100 flex flex-col font-sans">
      <Header />

      <main className="guide flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Breadcrumb */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Asosiy sahifaga qaytish</span>
          </Link>
        </div>

        {/* Hero */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <div className="w-16 h-16 rounded-3xl overflow-hidden border border-amber-500/30 mx-auto mb-4 shadow-sm bg-[#1B241D]">
            <KittoImage width={80} height={80} src="/kitto.svg" alt="Kitto" className="w-full h-full object-cover" />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight mb-4">
            Kitto haqida
          </h1>
          <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
            Kitto kitob almashmoqchi bo‘lgan kitobxonlarni birlashtiradi.
          </p>
        </div>

        {/* Mission Card */}
        <div className="p-8 sm:p-10 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 shadow-sm mb-12 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <h2 className="text-xl sm:text-2xl font-extrabold mb-3 text-stone-900 dark:text-stone-100">
            Maqsadimiz
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed mb-6">
            Har bir kitob yangi o‘quvchi topishini istaymiz. Kitto orqali yaqin atrofdagi kitobxonlardan asar topishingiz yoki o‘z kitobingizni ulashishingiz mumkin.
          </p>

        </div>

        {/* Core Values */}
        <div className="mb-12">
          <h3 className="text-xl font-extrabold text-center mb-8">
            Biz uchun muhim
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center mb-3">
                <Heart className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 mb-1">
                Ishonch
              </h4>
              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                Kitob holatini aniq yozing va kelishilgan muddatga rioya qiling.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-3">
                <Globe2 className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 mb-1">
                Tejamkorlik
              </h4>
              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                Bir kitobni navbat bilan o‘qisangiz, har safar yangi nusxa sotib olishingiz shart emas.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center mb-3">
                <Users className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 mb-1">
                Suhbat
              </h4>
              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                Kitob haqida fikr almashing va bir-biringizga yangi asarlar tavsiya qiling.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile App Bottom Nav */}
      <BottomNav />
    </div>
  );
}
