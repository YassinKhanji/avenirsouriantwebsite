import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './family.css';

export const metadata: Metadata = { title: 'Family area | Avenir Souriant', robots: { index: false, follow: false } };

export default function FamilyLayout({ children }: { children: ReactNode }) {
  return children;
}
