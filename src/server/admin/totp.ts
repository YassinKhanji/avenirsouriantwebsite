import 'server-only';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'crypto';
import { same } from '../secrets';

/** Codes of an authenticator app (RFC 6238): SHA-1, 6 digits, 30 seconds, what every such app expects. */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const newSecret = () => [...randomBytes(32)].map((b) => ABC[b & 31]).join(''); // 160 bits

function bytes(secret: string): Buffer {
  const bits = [...secret].map((c) => ABC.indexOf(c).toString(2).padStart(5, '0')).join('');
  return Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
}

export function codeAt(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac('sha1', bytes(secret)).update(counter).digest();
  return String((mac.readUInt32BE(mac[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

/** The half-minute a code belongs to, or null. One step of a slow or fast phone is accepted; a step already used is not. */
export function stepOf(secret: string, code: string, after: number): number | null {
  const now = Math.floor(Date.now() / 30_000);
  return [now, now - 1, now + 1].find((s) => s > after && same(codeAt(secret, s), code)) ?? null;
}

/** The keys lie sealed in the database: a copy of it alone makes no code. */
const key = (master: string) => createHash('sha256').update(`authenticator:${master}`).digest();
export function seal(plain: string, master: string): string {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(master), iv);
  return Buffer.concat([iv, c.update(plain, 'utf8'), c.final(), c.getAuthTag()]).toString('base64url');
}
export function unseal(sealed: string, master: string): string {
  const b = Buffer.from(sealed, 'base64url'), d = createDecipheriv('aes-256-gcm', key(master), b.subarray(0, 12));
  d.setAuthTag(b.subarray(-16));
  return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString('utf8');
}
