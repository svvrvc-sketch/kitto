import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";
import { ChatProvider } from "@/context/ChatContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthModal } from "@/components/AuthModal";
import { PhonePromptModal } from "@/components/PhonePromptModal";

const sansFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL('https://kitto.uz'),
  title: {
    default: "Kitto — O'zbekistonda bepul kitob almashish platformasi",
    template: '%s | Kitto.uz',
  },
  description:
    "O'zbekiston bo'ylab kitobxonlar bilan bepul kitob almashing. Istalgan viloyatdan qulay mutolaa va xolis kitob almashish ekotizimi.",
  keywords: ['kitto', 'kitto.uz', 'kitob almashish', 'kitob ulashish', 'bepul kitoblar', 'mutolaa', 'O\'zbekiston kitobxonlari'],
  icons: {
    icon: '/kitto.svg',
    shortcut: '/kitto.svg',
    apple: '/kitto.svg',
  },
  openGraph: {
    title: "Kitto — O'zbekistonda bepul kitob almashish platformasi",
    description: "O'zbekiston bo'ylab kitobxonlar bilan bepul kitob almashing. Istalgan viloyatdan qulay mutolaa va xolis kitob almashish ekotizimi.",
    url: 'https://kitto.uz',
    siteName: 'Kitto.uz',
    locale: 'uz_UZ',
    type: 'website',
    images: [
      {
        url: '/kittologo.jpg',
        width: 640,
        height: 640,
        alt: 'Kitto Logo',
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EFF6FC" },
    { media: "(prefers-color-scheme: dark)", color: "#0B2039" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uz" className={`dark ${sansFont.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var t = localStorage.getItem('kitto_theme');
                  if (t === 'light') {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.classList.add('light');
                  } else {
                    document.documentElement.classList.add('dark');
                    document.documentElement.classList.remove('light');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />
      </head>
      <body className="antialiased min-h-screen bg-[#EFF6FC] dark:bg-zinc-950 text-[#0B2039] dark:text-[#EFF6FC] font-sans selection:bg-amber-600 selection:text-white dark:selection:bg-amber-500 dark:selection:text-zinc-900 overflow-x-clip transition-colors duration-200">
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <ChatProvider>
                {children}
                <AuthModal />
                <PhonePromptModal />
              </ChatProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
