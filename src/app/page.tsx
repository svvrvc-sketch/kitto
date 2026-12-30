'use client';

import {Discover} from '@/components/Hub'
import { Sections } from '@/components/Sections';
import { Header } from '@/components/Header'
import {MarketBanner} from '@/components/Market'
import { Footer } from '@/components/Footer';
import { BottomNav } from '@/components/BottomNav';
export default function LandingPage() {


  return (
    <div className="min-h-screen bg-[#F6F2E9] dark:bg-stone-950 text-slate-900 dark:text-stone-100 flex flex-col font-sans transition-colors duration-200">
      {/* 1. Global Uniform Header */}
      <Header showSearch />

      <div data-page-content className="flex flex-1 flex-col">
        <main className="market welcome w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 lg:py-7 flex-1">
          <MarketBanner/>
          <Sections />
          <Discover/>
        </main>

        {/* Footer */}
        <Footer />
      </div>

      {/* Mobile App-style Bottom Navigation Dock */}
      <BottomNav />
    </div>
  );
}
