import type { ReactNode } from 'react';
import { FamilyArea } from '@/components/family/FamilyArea';

export default function AreaLayout({ children }: { children: ReactNode }) {
  return <FamilyArea>{children}</FamilyArea>;
}
