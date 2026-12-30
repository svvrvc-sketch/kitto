import { DesktopSidebar } from '@/components/Sidebar';
import { PageStretch } from "@/components/PageStretch";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@fontsource-variable/inter";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";
import { ChatProvider } from "@/context/ChatContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthModal } from "@/components/AuthModal";
import { PhonePromptModal } from "@/components/PhonePromptModal";
import { TelegramAppInit } from "@/components/TelegramAppInit";

export const metadata: Metadata = {
  manifest: '/manifest.webmanifest',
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
    { media: "(prefers-color-scheme: light)", color: "#F6F2E9" },
    { media: "(prefers-color-scheme: dark)", color: "#1B241D" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uz" className="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var t = localStorage.getItem('kitto_theme');
                  if (t === 'light' || (t !== 'dark' && !window.matchMedia('(prefers-color-scheme: dark)').matches)) {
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
      <body className="antialiased min-h-screen bg-[#F6F2E9] dark:bg-zinc-950 text-[#1B241D] dark:text-[#F6F2E9] font-sans selection:bg-amber-600 selection:text-white dark:selection:bg-amber-500 dark:selection:text-zinc-900 overflow-x-clip transition-colors duration-200">
        <TelegramAppInit />
        <PageStretch />
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <ChatProvider>
                <DesktopSidebar />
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
