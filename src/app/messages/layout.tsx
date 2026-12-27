import type { Viewport } from 'next';

export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, maximumScale: 1, userScalable: false,
  interactiveWidget: 'resizes-content', viewportFit: 'cover',
};

export default function MessagesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
