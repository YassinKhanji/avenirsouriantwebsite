import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic, Literata, Noto_Naskh_Arabic } from 'next/font/google';
import type { ReactNode } from 'react';
import { StaffArea } from '@/components/staff/StaffArea';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { THEME_FIRST } from '@/lib/themeFirst';
import './globals.css';
import './family/family.css';
import '@/components/staff/staff.css';

const literata = Literata({ variable: '--font-literata', subsets: ['latin', 'latin-ext'], axes: ['opsz'] });
const naskh = Noto_Naskh_Arabic({ variable: '--font-naskh', subsets: ['arabic'] });
const plex = IBM_Plex_Sans({ variable: '--font-plex', subsets: ['latin', 'latin-ext'], weight: ['400', '500', '600'] });
const plexArabic = IBM_Plex_Sans_Arabic({ variable: '--font-plex-arabic', subsets: ['arabic'], weight: ['400', '500', '600'], preload: false });
export const metadata: Metadata = { title: 'Avenir Souriant', robots: { index: false, follow: false }, icons: { icon: '/icon-48.png', apple: '/apple-touch-icon.png' }, formatDetection: { telephone: false } };
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#fffdf6' }, { media: '(prefers-color-scheme: dark)', color: '#0f2723' }], viewportFit: 'cover' };

/** The centre's private site (SITE=admin). The public site never contains it. */
export default function StaffLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_FIRST }} /></head>
      <body className={`${literata.variable} ${naskh.variable} ${plex.variable} ${plexArabic.variable} font-sans antialiased text-body min-h-screen flex flex-col`}>
        <LanguageProvider><StaffArea>{children}</StaffArea></LanguageProvider>
      </body>
    </html>
  );
}
