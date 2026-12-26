import { json, route, Refusal } from '@/server/http';
import { signedInStaff } from '@/server/admin/auth';
import { act } from '@/server/admin/actions';

/** Every admin read and write: { action, input }. The person, the role and the input are checked on every call. */
export const POST = route(async (req, body) => {
  const staff = await signedInStaff(req);
  if (!staff) throw new Refusal(401, 'signed_out');
  const input = body.input ?? {};
  if (typeof body.action !== 'string' || typeof input !== 'object' || Array.isArray(input)) throw new Refusal(400, 'invalid');
  return json({ data: await act(staff, body.action, input as Record<string, unknown>) });
});
