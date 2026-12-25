import 'server-only';
import { createRemoteJWKSet, jwtVerify } from 'jose';

let keys: ReturnType<typeof createRemoteJWKSet> | undefined;

/**
 * The address Cloudflare Access let through, or null. Its signed pass is checked on every request, so opening the
 * hosting address directly, without passing Cloudflare, shows nothing.
 * CF_ACCESS_TEAM is "https://<team>.cloudflareaccess.com", CF_ACCESS_AUD the application's audience tag.
 */
export async function gateEmail(headers: Headers): Promise<string | null> {
  if (process.env.NODE_ENV === 'development' && process.env.ADMIN_DEV_EMAIL) return process.env.ADMIN_DEV_EMAIL; // `next dev` only
  const team = process.env.CF_ACCESS_TEAM;
  const audience = process.env.CF_ACCESS_AUD;
  const pass = headers.get('cf-access-jwt-assertion');
  if (!team || !audience || !pass) return null;
  try {
    keys ??= createRemoteJWKSet(new URL(`${team}/cdn-cgi/access/certs`));
    const { payload } = await jwtVerify(pass, keys, { issuer: team, audience, algorithms: ['RS256'], requiredClaims: ['exp', 'email'] });
    return typeof payload.email === 'string' ? payload.email.toLowerCase() : null;
  } catch {
    return null;
  }
}
