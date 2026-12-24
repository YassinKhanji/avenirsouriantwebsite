'use client';

import { Closing } from '@/components/Closing';
import { CourseCards } from '@/components/CourseCards';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { useLanguage } from '@/contexts/LanguageContext';
import { HOME_TRANSLATIONS } from '@/lib/translations/home';

export default function Programs() {
  const { language } = useLanguage();
  const t = HOME_TRANSLATIONS[language].programs;
  return (
    <>
      <Header />
      <main className="flex-1 bg-paper">
        <div className="wrap pb-24 pt-14 sm:pt-20">
          <h1 className="display">{t.title}</h1>
          <p className="mt-4 text-lg text-body sm:text-xl">{t.body}</p>
          <CourseCards heading="h2" />
        </div>
        <Closing />
      </main>
      <Footer />
    </>
  );
}
