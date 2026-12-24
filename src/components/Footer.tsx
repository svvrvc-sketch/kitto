import Link from 'next/link';
import { ArrowUpRight, Send } from 'lucide-react';
import { Logo } from './Logo';

const links = [
  ['/catalog', 'Katalog'], ['/add-book', 'Kitob joylash'], ['/cabinet', 'Kabinet'], ['/wishlist', 'Istaklar'], ['/messages', 'Suhbatlar'],
  ['/how-it-works', 'Qo‘llanma'], ['/safety', 'Xavfsizlik'], ['/faq', 'Savollar'], ['/about', 'Biz haqimizda']
];

export function Footer() {
  return (
    <footer className="mt-auto px-4 pt-5 pb-28 sm:pb-8">
      <div className="kit-footer mx-auto max-w-7xl">
        <div className="flex flex-wrap gap-4 items-center justify-between">
          <Link href="/"><Logo showTagline={false} size={38}/></Link>
          <a href="https://t.me/kitto_admin" target="_blank" rel="noreferrer"
             className="inline-flex items-center gap-2 bg-teal-700 text-white rounded-2xl px-4 py-3 text-sm font-bold hover:bg-teal-800">
            <Send size={16}/> Yordam <ArrowUpRight size={16}/>
          </a>
        </div>
        <nav className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-6" aria-label="Sayt bo‘limlari">
          {links.map(([href,label]) => <Link key={href} href={href} className="text-sm font-semibold hover:underline">{label}</Link>)}
        </nav>
        <div className="pt-4 border-t border-slate-400/20 flex flex-wrap justify-between gap-2 text-xs">
          <span>© {new Date().getFullYear()} Kitto</span><span>O‘zbekiston bo‘ylab bepul kitob almashish</span>
        </div>
      </div>
    </footer>
  );
}
