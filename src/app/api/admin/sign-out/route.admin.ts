import { json, route } from '@/server/http';
import { signOutStaff } from '@/server/admin/auth';

export const POST = route(async (req) => {
  const res = json({ ok: true });
  res.headers.append('Set-Cookie', await signOutStaff(req));
  return res;
});
