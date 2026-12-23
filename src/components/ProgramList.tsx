'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { HOME_TRANSLATIONS, type AgeGroup, type ProgramRow } from '@/lib/translations/home';

const AGES: AgeGroup[] = ['all', 'kids', 'tweens', 'teens', 'adults'];

function Row({ row, soon, details, Name }: { row: ProgramRow; soon: string; details: string; Name: 'h3' | 'h4' }) {
  return (
    <li className="program-row group relative grid gap-x-8 gap-y-3 border-t border-line py-7 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_8.5rem]">
      <div>
        <p className="text-[0.95rem] text-muted">{row.who}</p>
        <Name className="font-heading text-[1.75rem] font-semibold leading-[1.15] text-ink">
          <Link href={`/programs/${row.slug}/`} className="underline-offset-[6px] after:absolute after:inset-0 group-hover:underline">{row.name}</Link>
        </Name>
        <p className="mt-1.5 max-w-[46ch] leading-relaxed text-body">{row.what}</p>
      </div>
      <div className="leading-relaxed text-ink md:pt-7">
        {row.when.map((w) => <p key={w}>{w}</p>)}
        {row.soon && <p className="mt-1 inline-flex items-center gap-2 font-medium text-primary"><span aria-hidden className="size-2 rotate-45 bg-secondary" />{soon}</p>}
      </div>
      <div className="flex items-baseline gap-2 md:block md:pt-6 md:text-end">
        <p className="font-heading text-[1.75rem] font-semibold leading-none text-ink">{row.price}</p>
        <p className="text-[0.95rem] text-muted">{row.priceNote}</p>
      </div>
      <span className="sr-only">{details}</span>
    </li>
  );
}

/** The programs as a course list, like a school calendar: who, what, when and how much on one line. */
export function ProgramList({ heading: Group = 'h3' }: { heading?: 'h2' | 'h3' }) {
  const { language } = useLanguage();
  const t = HOME_TRANSLATIONS[language].programs;
  const [age, setAge] = useState<AgeGroup>('all');
  return (
    <>
      <fieldset className="mt-8">
        <legend className="mb-3 text-body">{t.ageLabel}</legend>
        <div className="flex flex-wrap gap-2">
          {AGES.map((a) => (
            <label key={a} className="cursor-pointer rounded-md border border-line bg-white px-4 py-2.5 text-ink transition-colors hover:border-primary has-checked:border-primary has-checked:bg-primary has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-secondary">
              <input type="radio" name="age" value={a} checked={age === a} onChange={() => setAge(a)} className="sr-only" />
              {t.ages[a]}
            </label>
          ))}
        </div>
      </fieldset>
      <div aria-live="polite">
        {(['arabic', 'beyond'] as const).map((group) => {
          const rows = t.rows[group].filter((r) => age === 'all' || r.ages.includes(age));
          return (
            <section key={group} className="mt-12">
              <Group className="mb-4 font-heading text-[1.6rem] font-medium leading-none text-primary">{t[group]}</Group>
              {rows.length ? <ul className="border-b border-line">{rows.map((r) => <Row key={r.slug} row={r} soon={t.soon} details={t.details} Name={Group === 'h2' ? 'h3' : 'h4'} />)}</ul> : <p className="border-y border-line py-6 text-body">{t.none}</p>}
            </section>
          );
        })}
      </div>
    </>
  );
}
