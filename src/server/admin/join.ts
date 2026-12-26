import 'server-only';
import { after } from 'next/server';
import { getRecipients } from '@/lib/mailer';
import { rows, tx } from '../db';
import { Refusal, cookie, fault } from '../http';
import { meetingMail } from '../meetings';
import { hash, newToken } from '../secrets';
import { audit, opened, signed, type Role } from './auth';

// An invitation link: whoever holds it, and proves an address (Google, or the emailed code), joins the staff in the role it was made for.
// The database keeps only its hash. It ends after 7 days, after 50 people, when it is turned off, or when a new one for the same role is made.
const JOIN = 'as_admin_join';
const DAYS = 7;
const MOST = 50;
const ALIVE = `ended_at is null and created_at > now() - interval '${DAYS} days' and uses < ${MOST}`;
export type Invited = Extract<Role, 'office' | 'teacher'>;

export async function invite(staff: number, role: Invited): Promise<{ token: string }> {
  const token = newToken();
  await tx(async (db) => {
    await rows('update centre.staff_invites set ended_at = now() where role = $1 and ended_at is null', [role], db);
    await rows('insert into centre.staff_invites (token_hash, role, made_by) values ($1, $2, $3)', [hash(token), role, staff], db);
  });
  return { token };
}
export const endInvite = (role: Invited) => rows('update centre.staff_invites set ended_at = now() where role = $1 and ended_at is null', [role]);
export const invites = () =>
  rows<{ role: Invited; until: string; uses: number }>(`select role, created_at + interval '${DAYS} days' as until, uses from centre.staff_invites where ${ALIVE}`);

const alive = async (key: string) => (await rows<{ role: Invited }>(`select role from centre.staff_invites where token_hash = $1 and ${ALIVE}`, [key]))[0];

/** The link was opened: the role it gives, and, once the visitor has said their name, a cookie that carries both to the next steps. */
export async function openInvite(token: string, name?: string): Promise<{ role: Invited; cookie?: string }> {
  const key = hash(token), found = await alive(key);
  if (!found) throw new Refusal(404, 'link_ended');
  return { role: found.role, ...(name && { cookie: cookie(JOIN, await signed(JOIN, key, '1h', { name }), 3600, 'Strict') }) };
}
async function invited(req: Request) {
  const pass = await opened(req, JOIN);
  const found = pass?.sub ? await alive(pass.sub) : undefined;
  return found && { key: pass!.sub!, name: String(pass!.name), role: found.role };
}

/** Someone invited who chose a password: kept aside, out of the list, until the emailed code proves the address. */
export async function aside(req: Request, email: string): Promise<{ id: number } | undefined> {
  const by = await invited(req);
  if (!by) return undefined;
  await rows(`insert into centre.staff (email, name, role, active, pending) select $1, $2, $3, false, true
     where (select count(*) from centre.staff where pending) < ${MOST} on conflict (email) do nothing`, [email, by.name, by.role]);
  return (await rows<{ id: number }>('select id from centre.staff where email = $1 and pending', [email]))[0];
}

/** The address is proved: the person is on the staff from now on. Someone taken off the list stays off, whatever link they hold. */
export async function join(req: Request, email: string): Promise<void> {
  const by = await invited(req);
  if (!by) return;
  const joined = await tx(async (db) => {
    // the invitation is locked first, so people joining together cannot pass its limit
    const [open] = await rows(`select 1 as ok from centre.staff_invites where token_hash = $1 and ${ALIVE} for update`, [by.key], db);
    if (!open) return false;
    const [s] = await rows<{ id: number }>(
      `insert into centre.staff as s (email, name, role) values ($1, $2, $3)
       on conflict (email) do update set name = $2, role = $3, active = true, pending = false where s.pending returning id`, [email, by.name, by.role], db);
    if (!s) return false;
    await rows('update centre.staff_invites set uses = uses + 1 where token_hash = $1', [by.key], db);
    await audit(db, s.id, 'staff.joined', { role: by.role });
    return true;
  });
  if (!joined) return;
  const role = by.role === 'office' ? 'Administration' : 'Enseignant';
  after(() => meetingMail({
    to: getRecipients().to, replyTo: email, subject: `Nouveau membre du personnel\u00a0: ${by.name}`,
    text: `${by.name} (${email}) a rejoint l’équipe avec le lien d’invitation.\nRôle\u00a0: ${role}\n\nSi vous ne connaissez pas cette personne, retirez-lui l’accès dans la page Équipe et désactivez le lien.`,
  }).catch((e) => console.error('Centre not told of a new colleague:', fault(e))));
}
