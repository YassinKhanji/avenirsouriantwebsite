import type { Metadata } from 'next';
import Privacy from './Privacy';

export const metadata: Metadata = {
  title: 'Privacy | Avenir Souriant',
  description: 'What Avenir Souriant collects, why, and what you can ask us to do.',
  alternates: { canonical: 'https://www.avenirsouriant.com/privacy/' },
};

export default function Page() {
  return <Privacy />;
}
