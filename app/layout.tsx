import type { Metadata } from 'next';
import './globals.css';

const SITE_URL = 'https://github.com/Peter-Pix/launchpad';

export const metadata: Metadata = {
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
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
