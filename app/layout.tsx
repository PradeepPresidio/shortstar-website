import type { Metadata, Viewport } from 'next';
import { Unbounded, JetBrains_Mono, Inter } from 'next/font/google';
import './globals.css';
import { site } from '@/content/site';

const display = Unbounded({ subsets: ['latin'], variable: '--font-display', display: 'swap', weight: ['300', '500', '700'] });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap', weight: ['400', '700'] });
const body = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  alternates: { canonical: '/' },
  openGraph: { title: site.title, description: site.description, type: 'website', url: site.url, siteName: site.name },
  twitter: { card: 'summary_large_image', title: site.title, description: site.description },
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#05060F',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-bg="1" className={`${display.variable} ${mono.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
