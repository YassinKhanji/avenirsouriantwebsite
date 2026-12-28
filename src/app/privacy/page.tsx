import type { Metadata } from 'next';
import LegalPage from '@/components/LegalPage';
import { PRIVACY_DATE, PRIVACY_PAGE } from '@/lib/translations/privacyPage';

export const metadata: Metadata = {
  title: 'Privacy | Avenir Souriant',
  description: 'What Avenir Souriant collects, why, and what you can ask us to do.',
  alternates: { canonical: 'https://www.avenirsouriant.com/privacy/' },
};

export default function Page() {
  return <LegalPage text={PRIVACY_PAGE} day={PRIVACY_DATE} />;
}
