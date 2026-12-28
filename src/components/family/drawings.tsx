/** Each child gets a small drawn thing, never a first letter. */
const THINGS: Record<string, [string, React.ReactNode]> = {
  kite: ['#ffab1f', <><path d="M32 10 48 28 32 46 16 28z" fill="#fffdf6" /><path d="M32 10v36M16 28h32M32 46c-6 4 5 6 0 11" stroke="#0b4a3e" strokeWidth="2.5" fill="none" /></>],
  boat: ['#cfe8dc', <><path d="M12 40h40l-7 11H19z" fill="#0b4a3e" /><path d="M31 12v25H15z" fill="#ffab1f" /><path d="M34 18v19h13z" fill="#fffdf6" /></>],
  pear: ['#fff0cf', <><path d="M32 18c5 0 5 7 8 12 4 6 5 20-8 20s-12-14-8-20c3-5 3-12 8-12z" fill="#0a7a5e" /><path d="M32 18c0-4 2-7 5-8" stroke="#0b3a31" strokeWidth="3" fill="none" /></>],
  fish: ['#0b4a3e', <><path d="M12 32c8-13 24-13 32 0-8 13-24 13-32 0z" fill="#ffab1f" /><path d="m43 32 10-8v16z" fill="#cfe8dc" /><circle cx="21" cy="30" r="2.5" fill="#0b3a31" /></>],
  moon: ['#0a7a5e', <path key="m" d="M38 12a21 21 0 1 0 12 34A18 18 0 0 1 38 12z" fill="#fff0cf" />],
  bell: ['#fbe4e1', <><path d="M18 42V29a14 14 0 0 1 28 0v13l4 5H14z" fill="#ffab1f" /><circle cx="32" cy="52" r="4" fill="#0b4a3e" /></>],
};
/** The same learner has the same colour in the calendar. */
export const COLOUR: Record<string, string> = { kite: '#f59c10', boat: '#2fae8c', pear: '#8a6fd1', fish: '#3d86c6', moon: '#d0608c', bell: '#d9694f' };
export function Picture({ of, large }: { of: string; large?: boolean }) {
  const [ground, thing] = THINGS[of] ?? THINGS.kite;
  return <svg className="fam-face" data-large={large || undefined} viewBox="0 0 64 64" aria-hidden><rect width="64" height="64" fill={ground} />{thing}</svg>;
}
const ICONS = {
  home: 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z', schedule: 'M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7', payments: 'M4 7h16v11H4zM4 11h16M7.5 15h3',
  account: 'M12 11.5a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4M5 20c.6-3.8 3.3-5.5 7-5.5s6.4 1.7 7 5.5', next: 'm9.5 6 6 6-6 6', back: 'm14.5 6-6 6 6 6', bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4',
  close: 'm6.5 6.5 11 11M17.5 6.5l-11 11', search: 'M10.8 17a6.2 6.2 0 1 0 0-12.4 6.2 6.2 0 0 0 0 12.4M15.4 15.4 20 20', plus: 'M12 5v14M5 12h14', phone: 'M6.5 4h3l1.6 4.2-2 1.5a11 11 0 0 0 5.2 5.2l1.5-2L20 14.5v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4z', mail: 'M4 6.5h16v11H4zM4.5 7l7.5 6 7.5-6', pen: 'm5 19 1-4L16.5 4.5l3 3L9 18z', dots: 'M5.5 12h.01M12 12h.01M18.5 12h.01', check: 'm5.5 12.5 4.2 4.2L18.5 8',
  signups: 'M8 5h8v3H8zM8 6.5H5.5V20h13V6.5H16M9 12.5h6M9 16h4', classes: 'M12 6.5C10 5 7 4.6 4 5v13c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5zM12 6.5v13', meetings: 'M4 5h16v11H10l-4 4v-4H4z', families: 'M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11M3 19c.5-3.4 2.8-5 6-5s5.5 1.6 6 5M16 5.2a3 3 0 0 1 0 5.6M17.5 14.4c2 .7 3.2 2.2 3.5 4.6',
  print: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z', send: 'M20 4 10 14M20 4l-6 16-4-6-6-4z', pin: 'M12 21c4-4.5 6-7.6 6-10.5a6 6 0 0 0-12 0C6 13.4 8 16.5 12 21M12 12.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4', out: 'M10 5H5v14h5M14 8l4 4-4 4M18 12H9', team: 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M6.5 19c.4-3.3 2.5-5 5.5-5s5.1 1.7 5.5 5', log: 'M12 7v5l3 2M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16', paper: 'M6 4h8l4 4v12H6zM14 4v4h4M9 12h6M9 16h6',
};
export function Icon({ name }: { name: keyof typeof ICONS }) {
  return <svg className={`fam-icon${name === 'next' || name === 'back' || name === 'out' ? ' rtl:-scale-x-100' : ''}`} data-i={name} viewBox="0 0 24 24" aria-hidden><path d={ICONS[name]} /></svg>;
}
export function Sun({ up }: { up: boolean }) {
  return up
    ? <svg viewBox="-12 -12 24 24" aria-hidden><circle r="5.4" fill="currentColor" /><path d="M0-8V-11M0 8V11M8 0H11M-8 0H-11M5.7-5.7 7.8-7.8M-5.7-5.7-7.8-7.8M5.7 5.7 7.8 7.8M-5.7 5.7-7.8 7.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
    : <svg viewBox="-12 -12 24 24" aria-hidden><circle r="6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeDasharray="2.6 2.6" /></svg>;
}
export const GoogleMark = () => <svg aria-hidden viewBox="0 0 48 48" className="size-6"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>;
