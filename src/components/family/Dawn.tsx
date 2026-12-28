import { LivingLogo } from '@/components/LivingLogo';

/** Beside the questions on a computer: the logo, whose sun rises with every answer (0 to 1). */
export const Dawn = ({ day }: { day: number }) => <div className="fam-dawn" aria-hidden style={{ '--day': 0.2 + day * 0.8 } as React.CSSProperties}><LivingLogo /></div>;
