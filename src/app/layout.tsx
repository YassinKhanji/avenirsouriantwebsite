import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic, Literata, Noto_Naskh_Arabic } from "next/font/google";
import "./globals.css";
import { PageChange } from '@/components/PageChange';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { THEME_FIRST } from '@/lib/themeFirst';

// Headlines are set like a book: Literata, drawn for reading books, and a classic Naskh, the hand Arabic is printed and taught in.
// Texts, forms and buttons use Plex, one design for both scripts.
const literata = Literata({ variable: "--font-literata", subsets: ["latin", "latin-ext"], axes: ["opsz"] });
const naskh = Noto_Naskh_Arabic({ variable: "--font-naskh", subsets: ["arabic"] });
const plex = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"] });
const plexArabic = IBM_Plex_Sans_Arabic({ variable: "--font-plex-arabic", subsets: ["arabic"], weight: ["400", "500", "600"], preload: false });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffc14d" }, { media: "(prefers-color-scheme: dark)", color: "#0a2226" }],
};

export const metadata: Metadata = {
  title: "Avenir Souriant | Arabic Learning Centre in Montreal",
  description: "Avenir Souriant is a premier Arabic learning centre in Montreal offering interactive Arabic courses, robotics, sports, and creative activities for children. Build confidence in Arabic speakers with innovative, engaging programs.",
  keywords: ["Arabic learning", "Arabic courses", "Montreal", "children education", "language learning", "robotics", "STEM", "Arabic for non-speakers", "Saint-Laurent"],
  robots: "index, follow",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "Avenir Souriant | Arabic Learning Centre",
    description: "Premier learning centre for Arabic courses and enriching activities. Build confident Arabic speakers through innovative, interactive programs.",
    url: "https://avenirsouriant.com",
    type: "website",
    images: [
      {
        url: "https://avenirsouriant.com/images/Avenir_Souriant_Logo_2-removebg-preview.png",
        width: 1200,
        height: 630,
        alt: "Avenir Souriant Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Avenir Souriant | Arabic Learning Centre",
    description: "Premier Arabic learning centre in Montreal with interactive programs for all ages.",
    images: ["https://avenirsouriant.com/images/Avenir_Souriant_Logo_2-removebg-preview.png"],
  },
  alternates: {
    canonical: "https://avenirsouriant.com",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLdSchema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": "Avenir Souriant",
    "description": "Premier Arabic learning centre in Montreal offering interactive courses and enriching activities like STEM, soccer, and creative arts.",
    "url": "https://avenirsouriant.com",
    "logo": "https://avenirsouriant.com/icon.png",
    "telephone": "+15145815305",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "1325 Rue Cartier",
      "addressLocality": "Saint-Laurent",
      "addressRegion": "QC",
      "postalCode": "H4L 2N6",
      "addressCountry": "CA"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": "45.52291242952877",
      "longitude": "-73.68453472314545"
    },
    "image": "https://avenirsouriant.com/images/Avenir_Souriant_Logo_2-removebg-preview.png",
    "sameAs": [
      "https://www.facebook.com/profile.php?id=61573071398618",
      "https://www.linkedin.com/company/avenir-souriant/",
      "https://www.instagram.com/avenir.souriant/",
      "https://www.tiktok.com/@avenirsouriant"
    ],
    "priceRange": "$$",
    "openingHoursSpecification": {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": ["Saturday", "Sunday"],
      "opens": "09:00",
      "closes": "18:00"
    }
  };

  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_FIRST }} />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon-48.png" type="image/png" sizes="48x48" />
        <link rel="icon" href="/icon.png" type="image/png" sizes="512x512" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
        <script 
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdSchema) }}
        />
      </head>
      <body className={`${literata.variable} ${naskh.variable} ${plex.variable} ${plexArabic.variable} font-sans antialiased text-body min-h-screen flex flex-col`}>
        <LanguageProvider>
          <PageChange>{children}</PageChange>
        </LanguageProvider>
      </body>
    </html>
  );
}
