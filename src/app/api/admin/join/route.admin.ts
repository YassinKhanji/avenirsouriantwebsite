import { json, route } from '@/server/http';
import { openInvite } from '@/server/admin/join';
import { text } from '@/server/input';

/** { token } answers with the role the link gives; with { name } too, the visitor may go on to Google or a password. */
export const POST = route(async (_req, input) => {
  const { role, cookie } = await openInvite(text(input, 'token', 100), input.name === undefined ? undefined : text(input, 'name', 120));
  const res = json({ role });
  if (cookie) res.headers.append('Set-Cookie', cookie);
  return res;
});
