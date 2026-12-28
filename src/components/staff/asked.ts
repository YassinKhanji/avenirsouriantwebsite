import { useEffect } from 'react';

type What = 'signup' | 'class' | 'family' | 'invite';
const asked = new Set<What>();
/** Another place asks for a panel, then opens the page that holds it. Asked for once, so going back does not open it again; a page already open answers at once. */
export const ask = (what: What) => { asked.add(what); dispatchEvent(new Event('asked')); };
export function useAsked(what: What, open: () => void) {
  useEffect(() => {
    const go = () => { if (asked.delete(what)) open(); };
    go(); addEventListener('asked', go);
    return () => removeEventListener('asked', go);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- opening a panel never depends on what changed since
  }, []);
}
