/** Each child gets a small drawn thing, never a first letter. */
const THINGS: Record<string, [string, React.ReactNode]> = {
  kite: ['#ffab1f', <><path d="M32 10 48 28 32 46 16 28z" fill="#fffdf6" /><path d="M32 10v36M16 28h32M32 46c-6 4 5 6 0 11" stroke="#0b4a3e" strokeWidth="2.5" fill="none" /></>],
  boat: ['#cfe8dc', <><path d="M12 40h40l-7 11H19z" fill="#0b4a3e" /><path d="M31 12v25H15z" fill="#ffab1f" /><path d="M34 18v19h13z" fill="#fffdf6" /></>],
  pear: ['#fff0cf', <><path d="M32 18c5 0 5 7 8 12 4 6 5 20-8 20s-12-14-8-20c3-5 3-12 8-12z" fill="#0a7a5e" /><path d="M32 18c0-4 2-7 5-8" stroke="#0b3a31" strokeWidth="3" fill="none" /></>],
  fish: ['#0b4a3e', <><path d="M12 32c8-13 24-13 32 0-8 13-24 13-32 0z" fill="#ffab1f" /><path d="m43 32 10-8v16z" fill="#cfe8dc" /><circle cx="21" cy="30" r="2.5" fill="#0b3a31" /></>],
  moon: ['#0a7a5e', <path key="m" d="M38 12a21 21 0 1 0 12 34A18 18 0 0 1 38 12z" fill="#fff0cf" />],
  bell: ['#fbe4e1', <><path d="M18 42V29a14 14 0 0 1 28 0v13l4 5H14z" fill="#ffab1f" /><circle cx="32" cy="52" r="4" fill="#0b4a3e" /></>],
};
export function Picture({ of, large }: { of: string; large?: boolean }) {
  const [ground, thing] = THINGS[of] ?? THINGS.kite;
  return <svg className="fam-face" data-large={large || undefined} viewBox="0 0 64 64" aria-hidden><rect width="64" height="64" fill={ground} />{thing}</svg>;
}
const ICONS = {
  home: 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z', schedule: 'M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7', payments: 'M4 7h16v11H4zM4 11h16M7.5 15h3',
  account: 'M12 11.5a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4M5 20c.6-3.8 3.3-5.5 7-5.5s6.4 1.7 7 5.5', next: 'm9 5 7 7-7 7', back: 'm15 5-7 7 7 7', bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4',
};
export function Icon({ name }: { name: keyof typeof ICONS }) {
  return <svg className={`fam-icon${name === 'next' || name === 'back' ? ' rtl:-scale-x-100' : ''}`} viewBox="0 0 24 24" aria-hidden><path d={ICONS[name]} /></svg>;
}
export function Sun({ up }: { up: boolean }) {
  return up
    ? <svg viewBox="-12 -12 24 24" aria-hidden><circle r="5.4" fill="currentColor" /><path d="M0-8V-11M0 8V11M8 0H11M-8 0H-11M5.7-5.7 7.8-7.8M-5.7-5.7-7.8-7.8M5.7 5.7 7.8 7.8M-5.7 5.7-7.8 7.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
    : <svg viewBox="-12 -12 24 24" aria-hidden><circle r="6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeDasharray="2.6 2.6" /></svg>;
}
