'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Shield, CheckCircle, AlertTriangle, MapPin, PhoneCall, UserCheck } from 'lucide-react';
import { Header } from '@/components/Header';
import { BottomNav } from '@/components/BottomNav';

export default function SafetyPage() {
  return (
    <div className="min-h-screen bg-[#F7F8FC] dark:bg-stone-950 text-stone-900 dark:text-stone-100 flex flex-col font-sans">
      <Header />

      <main className="guide flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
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
            href="/cabinet?tab=safety"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 hover:text-amber-700 transition-colors"
          >
            <span>Kabinet ichida ko‘rish &rarr;</span>
          </Link>
        </div>

        {/* Hero */}
        <div className="mb-10 text-center max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-amber-600 text-white flex items-center justify-center mx-auto mb-4 shadow-sm">
            <Shield className="w-6 h-6 stroke-[2]" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
            Xavfsizlik va maxfiylik
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            Uchrashuv va kitob almashish uchun tavsiyalar.
          </p>
        </div>

        {/* Rules Grid */}
        <div className="space-y-6 mb-12">
          {/* Rule 1: Uchrashuv joylari */}
          <div className="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 shadow-xs flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 mb-1">
                1. Uchrashuvlarni gavjum va xavfsiz joylarda o‘tkazing
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                Kunduzi kutubxona yoki boshqa gavjum joyda uchrashing. Uy manzilingizni yubormang.
              </p>
            </div>
          </div>

          {/* Rule 2: Kitobni asrab-avaylash */}
          <div className="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 shadow-xs flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 mb-1">
                2. Kitobni o‘z mulkingizdek asrab o‘qing
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                Sahifalarni buklamang, kitobga yozmang. Uni olgan holatingizda qaytaring.
              </p>
            </div>
          </div>

          {/* Rule 3: Chatda topshirishni tasdiqlash */}
          <div className="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 shadow-xs flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 mb-1">
                3. Suhbatda topshirishni tasdiqlang
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                Kitobni olganingizdan keyingina suhbatda tasdiqlang.
              </p>
            </div>
          </div>

          {/* Rule 4: Haqiqiy profil va telefon */}
          <div className="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 shadow-xs flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-700 dark:text-purple-400 flex items-center justify-center shrink-0">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 mb-1">
                4. Tasdiqlangan telefon raqam
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                Telefon raqamingizni yangilab turing. Tasdiqlash kodlarini boshqalarga bermang.
              </p>
            </div>
          </div>

          {/* Rule 5: Maxfiylik va Ma'lumotlar himoyasi */}
          <div className="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 shadow-xs flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 mb-1">
                5. Shaxsiy maʼlumotlar maxfiyligi (Privacy Policy)
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                E’londa shaxsiy ma’lumotlarni yozmang. Xaritada uy o‘rniga jamoat joyini belgilang.
              </p>
            </div>
          </div>
        </div>

        {/* Warning Section */}
        <div className="p-6 sm:p-7 rounded-3xl bg-red-500/10 border border-red-500/30 text-red-950 dark:text-red-200 mb-12">
          <div className="flex items-center gap-2 mb-2 font-bold text-sm sm:text-base text-red-700 dark:text-red-400">
            <AlertTriangle className="w-5 h-5" />
            <span>Qoidabuzarliklar uchun choralar</span>
          </div>
          <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
            Muammo yuz bersa, yozishmalarni saqlang va yordam xizmatiga murojaat qiling.
          </p>
        </div>
      </main>

      {/* Mobile App Bottom Nav */}
      <BottomNav />
    </div>
  );
}
