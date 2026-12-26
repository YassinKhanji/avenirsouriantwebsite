'use client';

import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { useLanguage } from '@/contexts/LanguageContext';
import { COMMON_TRANSLATIONS } from '@/lib/translations/common';
import { CONTACT_PAGE_TRANSLATIONS } from '@/lib/translations/contactPage';
import { HOME_TRANSLATIONS } from '@/lib/translations/home';
import { PRIVACY_LINK } from '@/lib/translations/privacyPage';

const MAP = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2795.3614050226385!2d-73.68453472314545!3d45.52291242952877!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x4cc9185a536066db%3A0xc665dc9b32c3f847!2s1325%20Rue%20Cartier%2C%20Saint-Laurent%2C%20QC%20H4L%202N6%2C%20Canada!5e0!3m2!1sen!2sus!4v1716688530000!5m2!1sen!2sus';
const link = 'font-medium text-primary underline underline-offset-4 hover:text-ink';
const input = 'mt-2 block min-h-12 w-full rounded-xl border border-field bg-white px-4 py-3 text-base text-ink';

export default function Contact() {
  const { language } = useLanguage();
  const t = CONTACT_PAGE_TRANSLATIONS[language];
  const centre = HOME_TRANSLATIONS[language].centre;
  const footer = COMMON_TRANSLATIONS[language].footer;
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const sent = useRef<HTMLDivElement>(null);

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { name, email, phone, comment } = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const empty = Object.entries({ name, email, phone }).find(([, v]) => !v.trim());
    if (empty) {
      (e.currentTarget.elements.namedItem(empty[0]) as HTMLInputElement).focus();
      return setError(t.form.errorRequired);
    }
    setError('');
    setState('sending');
    try {
      const res = await fetch('/api/send-email/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'contact', name, email, phone, comment }),
      });
      if (!res.ok) throw new Error();
      setState('sent');
      setTimeout(() => sent.current?.focus());
    } catch {
      setError(t.form.errorNetwork);
      setState('idle');
    }
  };

  return (
    <>
      <Header />
      <main className="flex-1">
        <div className="wrap grid gap-x-20 gap-y-14 pb-20 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div>
            <h1 className="display">{t.hero.title}</h1>
            <p className="mt-5 max-w-[44ch] text-lg leading-relaxed text-body">{t.hero.subtitle}</p>
            <ul className="mt-9 space-y-3 text-lg">
              <li><a href="tel:+15145815305" dir="ltr" className={link}>(514) 581-5305</a></li>
              <li><a href="tel:+14387651289" dir="ltr" className={link}>(438) 765-1289</a></li>
              <li><a href="mailto:administration@avenirsouriant.com" dir="ltr" className={`${link} break-all`}>administration@avenirsouriant.com</a></li>
            </ul>
            <address className="mt-9 not-italic leading-relaxed text-ink">
              <span dir="ltr" className="inline-block text-start">1325 Rue Cartier<br />Saint-Laurent, QC H4L 2N6</span><br />
              <a href="https://maps.google.com/?q=1325+Rue+Cartier,+Saint-Laurent,+QC+H4L+2N6" target="_blank" rel="noopener noreferrer" className={link}>{centre.map}</a>
            </address>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/real/entrance.webp" alt={centre.door} width={1052} height={800} loading="lazy" className="photo-real mt-9 max-w-[34rem]" />
          </div>

          {state === 'sent' ? (
            <div ref={sent} tabIndex={-1} role="status" className="self-start border-s-4 border-secondary bg-secondary-light p-8">
              <h2 className="title">{t.form.successTitle}</h2>
              <p className="mt-3 text-lg leading-relaxed text-ink">{t.form.successMessage}</p>
            </div>
          ) : (
            <form onSubmit={send} noValidate className="rounded-3xl bg-tint p-6 sm:p-10">
              <h2 className="title">{t.form.heading}</h2>
              <div className="mt-7 space-y-5 font-medium text-ink">
                <label className="block">{t.form.fullName}<input name="name" autoComplete="name" required className={input} /></label>
                <label className="block">{t.form.email}<input name="email" type="email" autoComplete="email" required dir="ltr" className={input} /></label>
                <label className="block">{t.form.phone}<input name="phone" type="tel" autoComplete="tel" required dir="ltr" className={input} /></label>
                <label className="block">{t.form.message}<textarea name="comment" rows={4} className={input} /></label>
              </div>
              {error && <p role="alert" className="field-error">{error}</p>}
              <button type="submit" disabled={state === 'sending'} className="btn btn-ink mt-7 max-sm:w-full disabled:opacity-60">{state === 'sending' ? t.form.submittingBtn : t.form.submitBtn}</button>
              <p className="mt-3"><Link href="/privacy/" className={`${link} inline-flex min-h-11 items-center`}>{PRIVACY_LINK[language]}</Link></p>
            </form>
          )}
        </div>
        <iframe src={MAP} title={footer.viewMap} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="block h-[26rem] w-full border-0 bg-tint" />
      </main>
      <Footer />
    </>
  );
}
