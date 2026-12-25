import { route } from '@/server/http';
import { signedInStaff, staffAtGate } from '@/server/admin/auth';

/** Which screen to show: make a passkey (passkeys 0), use it (signedIn false), or the dashboard. */
export const GET = route(async (req) => {
  const { name, email, role, passkeys } = await staffAtGate(req);
  return { name, email, role, passkeys, signedIn: Boolean(await signedInStaff(req)) };
});
