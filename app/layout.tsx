import type { Metadata } from 'next';
import './globals.css';
import LangSetter from './components/LangSetter';

const SITE_URL = 'https://github.com/Peter-Pix/launchpad';

export const metadata: Metadata = {
  icons: {
    icon: '/icon.png',
  },
  title: 'Launchpad — app launcher',
  description: 'Central launcher for all your local apps. Auto-discovery, status, one-click start.',
  openGraph: {
    title: 'Launchpad',
    description: 'Central launcher for all your local apps. Auto-discovery, status, one-click start.',
    url: SITE_URL,
    siteName: 'Launchpad',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Launchpad — app launcher',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Launchpad',
    description: 'Central launcher for all your local apps. Auto-discovery, status, one-click start.',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // lang="en" is the static server fallback. The client-side <LangSetter/>
  // syncs document.documentElement.lang to the stored i18n language (en/cs)
  // from lib/i18n.ts (localStorage `launchpad.lang`).
  return (
    <html lang="en">
      <body>
        <LangSetter />
        {children}
      </body>
    </html>
  );
}
