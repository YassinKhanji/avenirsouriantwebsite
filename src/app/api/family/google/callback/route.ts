import { cookie, fault, readCookie } from '@/server/http';
import { googleAccount, googleReady, signIn } from '@/server/familyAuth';
import { same } from '@/server/secrets';

export async function GET(req: Request) {
  const done = (path: string, signedIn?: string) => {
    const headers = new Headers({ Location: new URL(path, req.url).href, 'Cache-Control': 'no-store' });
    headers.append('Set-Cookie', cookie('as_google', '', 0));
    if (signedIn) headers.append('Set-Cookie', signedIn);
    return new Response(null, { status: 302, headers });
  };
  const q = new URL(req.url).searchParams;
  const [state, nonce, verifier] = (readCookie(req, 'as_google') ?? '').split('.');
  const code = q.get('code');
  if (!googleReady() || !code || !verifier || !same(state, q.get('state') ?? '')) return done('/family/sign-in/?google=failed');
  try {
    return done('/family/', await signIn(await googleAccount(code, verifier, nonce)));
  } catch (e) {
    console.error('Google sign-in failed:', fault(e));
    return done('/family/sign-in/?google=failed');
  }
}
