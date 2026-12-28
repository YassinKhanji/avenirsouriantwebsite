import { LivingLogo } from '@/components/LivingLogo';

/** The logo as a scene beside the questions: its sun rises, and the sky warms, with every answer (0 to 1). */
export function Dawn({ day }: { day: number }) {
  return <div className="fam-dawn" aria-hidden data-sky={Math.round(day * 3)} style={{ '--day': 0.25 + day * 0.75 } as React.CSSProperties}><LivingLogo /></div>;
}
