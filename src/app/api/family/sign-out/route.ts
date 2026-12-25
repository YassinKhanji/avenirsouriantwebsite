import { json, route } from '@/server/http';
import { signOut } from '@/server/familyAuth';

export const POST = route(async (req) => {
  const res = json({ ok: true });
  res.headers.append('Set-Cookie', await signOut(req));
  return res;
});
