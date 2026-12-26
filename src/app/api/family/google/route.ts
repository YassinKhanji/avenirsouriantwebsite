import { createHash } from 'crypto';
import { cookie } from '@/server/http';
import { googleReady, googleReturn } from '@/server/familyAuth';
import { newToken } from '@/server/secrets';

export const dynamic = 'force-dynamic';

/** Sends the visitor to Google. Until the Google keys are set, back to the sign-in page. */
export function GET(req: Request) {
  if (!googleReady()) return Response.redirect(new URL('/family/sign-in/?google=off', req.url));
  const [state, nonce, verifier] = [newToken(), newToken(), newToken()];
  const to = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  to.search = new URLSearchParams({
    client_id: process.env.GOOGLE_SIGNIN_CLIENT_ID!, redirect_uri: googleReturn(), response_type: 'code', scope: 'openid email profile',
    state, nonce, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', prompt: 'select_account',
  }).toString();
  return new Response(null, { status: 302, headers: { Location: to.href, 'Cache-Control': 'no-store', 'Set-Cookie': cookie('as_google', `${state}.${nonce}.${verifier}`, 600) } });
}
