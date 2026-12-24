'use client';

import React, { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TelegramLogin } from '@/components/TelegramLogin';
import { useAuth } from '@/context/AuthContext';
import { LogoIcon } from '@/components/Logo';
import {
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import Link from 'next/link';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '/cabinet';

  const { isAuthenticated, user } = useAuth();


  useEffect(() => {
    if (isAuthenticated && user) {
      router.replace(redirectTarget);
    }
  }, [isAuthenticated, user, redirectTarget, router]);

  return (
    <div className="access-screen min-h-screen bg-[#F6F2E9] dark:bg-zinc-950 text-stone-900 dark:text-stone-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-stone-200/90 dark:border-zinc-800 rounded-3xl shadow-editorial p-7 sm:p-9 text-center space-y-6">
        {/* Logo & Headline */}
        <div>
          <Link href="/" className="inline-flex items-center gap-2 mb-3 group">
            <div className="p-2 rounded-2xl bg-amber-600 text-white shadow-md group-hover:scale-105 transition-transform">
              <LogoIcon size={32} />
            </div>
            <span className="font-sans text-2xl font-bold tracking-tight">Kitto.</span>
          </Link>
          <h1 className="font-sans text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
            Tizimga kirish
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-zinc-400 mt-1 max-w-xs mx-auto">
            Telegram orqali javoningiz va suhbatlaringizga kiring.
          </p>
        </div>

        <TelegramLogin />

        {/* 15-Day Inactivity Security Info Box */}
        <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 text-left space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-300">
            <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Hisob xavfsizligi</span>
          </div>
          <p className="text-[11px] text-stone-600 dark:text-zinc-400 leading-relaxed">
            15 kun kirmasangiz, tizim sizni hisobdan avtomatik chiqaradi.
          </p>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Kitoblaringiz va barcha maʼlumotlaringiz abadiy saqlanadi</span>
          </div>
        </div>

        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Bosh sahifaga qaytish</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F2E9] dark:bg-zinc-950 flex items-center justify-center">
          <div className="animate-pulse font-sans text-lg text-stone-600">Kirish oynasi yuklanmoqda...</div>
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
