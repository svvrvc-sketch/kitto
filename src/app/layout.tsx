import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";
import { ChatProvider } from "@/context/ChatContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthModal } from "@/components/AuthModal";
import { PhonePromptModal } from "@/components/PhonePromptModal";

const sansFont = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const headingFont = Manrope({ subsets: ["latin"], variable: "--font-heading", display: "swap" });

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
    icon: '/kittologo.jpg',
    shortcut: '/kittologo.jpg',
    apple: '/kittologo.jpg',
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
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8F7F4" },
    { media: "(prefers-color-scheme: dark)", color: "#141413" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uz" className={`dark ${sansFont.variable} ${headingFont.variable}`} suppressHydrationWarning>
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
      <body className="antialiased min-h-screen bg-[#F8F7F4] dark:bg-zinc-950 text-[#141413] dark:text-[#F8F7F4] font-sans selection:bg-emerald-600 selection:text-white dark:selection:bg-emerald-500 dark:selection:text-zinc-900 overflow-x-clip transition-colors duration-200">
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
