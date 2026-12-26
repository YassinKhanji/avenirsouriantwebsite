import { audit, signedInStaff } from '@/server/admin/auth';
import { paper } from '@/server/admin/paper';
import { route, Refusal } from '@/server/http';
import { oneOf } from '@/server/input';

/** ?kind=registration|idea|attendance|list &lang=en|fr|ar &id= (a registration to fill in, or the class). A page to print; `list` is a file for Excel. */
export const GET = route(async (req) => {
  const staff = await signedInStaff(req);
  // a paper opens in its own tab: after half an hour away the door opens there, not a line of code
  if (!staff && req.headers.get('sec-fetch-dest') === 'document') return new Response(null, { status: 303, headers: { Location: '/', 'Cache-Control': 'no-store' } });
  if (!staff) throw new Refusal(401, 'signed_out');
  const q = Object.fromEntries(new URL(req.url).searchParams);
  const kind = oneOf(q, 'kind', ['registration', 'idea', 'attendance', 'list']);
  const made = await paper(staff, kind, oneOf(q, 'lang', ['en', 'fr', 'ar']), q.id ?? null);
  if (q.id || kind === 'list') await audit(undefined, staff.id, `paper.${kind}`, q.id ? { id: q.id } : {}); // it holds families' information
  return made;
});
