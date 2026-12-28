import type { Metadata } from 'next';
import LegalPage from '@/components/LegalPage';
import { TERMS_DATE, TERMS_PAGE } from '@/lib/translations/termsPage';

export const metadata: Metadata = {
  title: 'Terms | Avenir Souriant',
  description: 'What you can expect from Avenir Souriant, and what we ask of you.',
  alternates: { canonical: 'https://www.avenirsouriant.com/terms/' },
};

export default function Page() {
  return <LegalPage text={TERMS_PAGE} day={TERMS_DATE} />;
}
