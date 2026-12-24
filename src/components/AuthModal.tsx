'use client';

import { useLayer } from '@/components/useLayer';
import React, { useState } from 'react';
import Link from 'next/link';
import { TelegramLogin } from '@/components/TelegramLogin';
import { useAuth } from '@/context/AuthContext';
import {
  X,
  ShieldCheck,
} from 'lucide-react';
import { LogoIcon } from './Logo';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authModalReason,
    closeAuthModal,
  } = useAuth();

  const [agreedToTerms, setAgreedToTerms] = useState(true);

  const layer = useLayer(isAuthModalOpen, closeAuthModal, 'Kirish');

  if (!layer.visible) return null;

  return (
    <div
      {...layer.props} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-md animate-in fade-in duration-200"
      onClick={closeAuthModal}
    >
      <div
        className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200/90 dark:border-zinc-800 shadow-2xl p-7 text-center space-y-5 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={closeAuthModal}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-400 hover:text-stone-700 transition-colors"
          title="Yopish"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand */}
        <div>
          <div className="w-12 h-12 rounded-2xl bg-amber-600 text-white flex items-center justify-center mx-auto mb-3 shadow-md">
            <LogoIcon size={26} />
          </div>
          <h2 className="font-sans text-xl font-bold text-stone-900 dark:text-stone-100">
            Kitto tizimiga kirish
          </h2>
          {authModalReason && (
            <p className="text-xs text-amber-700 dark:text-amber-400 font-medium mt-1">
              {authModalReason}
            </p>
          )}
        </div>

        <div className="space-y-3">
          {/* Terms & Privacy Agreement Checkbox */}
          <div className="pt-1 pb-1">
            <label className="flex items-start gap-2.5 text-[11px] text-stone-600 dark:text-stone-400 text-left cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => {
                  setAgreedToTerms(e.target.checked);
                }}
                className="mt-0.5 w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer shrink-0"
              />
              <span>
                Men Kitto{' '}
                <Link
                  href="/safety"
                  target="_blank"
                  className="text-amber-600 dark:text-amber-400 font-bold underline hover:text-amber-700"
                >
                  Xavfsizlik va Maxfiylik qoidalari
                </Link>
                ga toʻliq roziman hamda kitoblarni o‘z vaqtida ehtiyotlab qaytarish majburiyatini olaman.
              </span>
            </label>
          </div>

          <TelegramLogin disabled={!agreedToTerms} onSuccess={closeAuthModal} />
        </div>

        {/* 15-Day Inactivity Security Info */}
        <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 text-left space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-300">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>15 kun kirmasangiz, hisobingizdan avtomatik chiqiladi.</span>
          </div>
          <p className="text-[11px] text-stone-600 dark:text-zinc-400 leading-snug">
            15 kun kirmasangiz, hisobingizdan xavfsiz chiqiladi, lekin barcha kitob va xabarlaringiz saqlanadi.
          </p>
        </div>
      </div>
    </div>
  );
};
