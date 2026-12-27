import { SUPPORT_TELEGRAM } from "@/lib/support";
import { Install } from './Install';
import Link from 'next/link';
import { ArrowUpRight, Send } from 'lucide-react';
import { Logo } from './Logo';

const links = [
  ['/how-it-works', 'Qo‘llanma'], ['/safety', 'Xavfsizlik'], ['/faq', 'Savollar'], ['/about', 'Biz haqimizda']
];

export function Footer() {
  return (
    <footer className="site-footer mt-auto">
      <div className="kit-footer">
        <div className="flex flex-wrap gap-4 items-center justify-between">
          <Link href="/"><Logo showTagline={false} size={30}/></Link>
          <a href={`https://t.me/${SUPPORT_TELEGRAM}`} target="_blank" rel="noreferrer"
             className="inline-flex items-center gap-2 bg-teal-700 text-white rounded-2xl px-4 py-3 text-sm font-bold hover:bg-teal-800">
            <Send size={16}/> Yordam <ArrowUpRight size={16}/>
          </a>
        </div>
        <nav className="footer-links" aria-label="Yordam va ma’lumot">
          {links.map(([href,label]) => <Link key={href} href={href} className="text-sm font-semibold hover:underline">{label}</Link>)}
          <Install />
        </nav>
        <div className="footer-legal">
          <span>© {new Date().getFullYear()} Kitto</span>
          <p>Hudud chegaralari: <a className="underline underline-offset-2" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>, <a className="underline underline-offset-2" href="https://www.geoboundaries.org/" target="_blank" rel="noreferrer">geoBoundaries</a> (ODbL).</p>
        </div>
      </div>
    </footer>
  );
}
