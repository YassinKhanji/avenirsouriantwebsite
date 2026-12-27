'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/family/drawings';
import { asked } from '@/components/staff/AddPanel';
import { Pick } from '@/components/staff/parts';
import { useStaff } from '@/components/staff/StaffArea';
import type { Language } from '@/contexts/LanguageContext';

const NAMES: [Language, string][] = [['fr', 'Français'], ['en', 'English'], ['ar', 'العربية']];

/** The blank papers. They hold nobody's information, so they are plain files. */
export default function Forms() {
  const { t, lang } = useStaff(), [paper, setPaper] = useState<Language>(lang);
  return (
    <div className="fam-page">
      <Link href="/more" className="fam-back"><Icon name="back" />{t.more}</Link>
      <h1 className="mb-1">{t.forms}</h1>
      <div className="staff-column">
        <div className="fam-card"><Pick label={t.paperLanguage} value={paper} change={setPaper} options={NAMES.map(([l, n]) => [l, <span key={l} lang={l}>{n}</span>])} /></div>
        <ul className="staff-papers">
          {([['registration', t.paperRegistration, t.paperRegistrationText], ['idea', t.paperIdea, t.paperIdeaText]] as const).map(([k, name, text]) => (
            <li key={k}>
              <svg viewBox="0 0 60 78" aria-hidden data-two={k === 'idea' || undefined}><path d="M9 7h48v68H9z" /><path d="M3 2h48v68H3z" /><path d="M9 11h9M22 10h20M22 13.5h14M9 23h12M9 31h36M9 39h36M9 47h16M29 47h16M9 55h36M9 63h16M29 63h16" /></svg>
              <div><h2>{name}</h2><p>{text}</p><a className="btn btn-ink" href={`/forms/avenir-${k}-${paper}.pdf`} download>{t.downloadPdf}</a></div>
            </li>
          ))}
        </ul>
        <p className="mt-7">{t.paperBack} <Link href="/sign-ups" onClick={() => { asked.add = true; }} className="fam-link">{t.addSignup}</Link></p>
      </div>
    </div>
  );
}
