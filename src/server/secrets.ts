import 'server-only';
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'crypto';

/** Session tokens and codes are kept only as hashes: a copy of the database signs nobody in. */
export const hash = (s: string) => createHash('sha256').update(s).digest('hex');
export const newToken = () => randomBytes(32).toString('base64url');
export const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0');
export const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
