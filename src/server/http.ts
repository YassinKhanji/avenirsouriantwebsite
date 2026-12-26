import 'server-only';

/** A refusal the visitor may see: a short code the page puts into words, in the visitor's language. */
export class Refusal extends Error {
  constructor(readonly status: number, readonly code: string) {
    super(code);
  }
}

/** What may be logged of a failure: its name and code. A message can hold a family's details. */
export function fault(e: unknown): string {
  const f = (e ?? {}) as { name?: string; code?: string | number };
  return `${f.name ?? 'Error'} ${f.code ?? ''}`.trim();
}

const headers = { 'Cache-Control': 'no-store' };
export const json = (body: unknown, status = 200) => Response.json(body, { status, headers });

/** A write must come from a page of this same site. */
function sameSite(req: Request): boolean {
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export type Input = Record<string, unknown>;

/** Wraps a route: same-site check and JSON body for a write, known refusals as codes, anything else logged and answered 500. */
export function route(run: (req: Request, input: Input) => Promise<unknown>) {
  return async (req: Request): Promise<Response> => {
    try {
      let input: Input = {};
      if (req.method !== 'GET') {
        if (!sameSite(req)) throw new Refusal(403, 'other_site');
        const raw = await req.text();
        if (raw.length > 50_000) throw new Refusal(413, 'too_large');
        try {
          input = raw ? JSON.parse(raw) : {};
        } catch {
          throw new Refusal(400, 'invalid');
        }
        if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Refusal(400, 'invalid');
      }
      const out = await run(req, input);
      return out instanceof Response ? out : json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof Refusal) return json({ error: e.code }, e.status);
      // the database's own rules: a day that exists already, an end before its start
      const code = (e as { code?: string } | null)?.code;
      if (code === '23505') return json({ error: 'already_there' }, 409);
      if (code === '23514') return json({ error: 'invalid' }, 400);
      console.error('Request failed:', new URL(req.url).pathname, fault(e));
      return json({ error: 'unavailable' }, 500);
    }
  };
}

export function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.get('cookie') ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k !== name) continue;
    try { return decodeURIComponent(v.join('=')); } catch { return undefined; } // damaged: as if it were not there
  }
  return undefined;
}

export function cookie(name: string, value: string, maxAge: number, sameSiteMode: 'Lax' | 'Strict' = 'Lax'): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=${sameSiteMode}; Max-Age=${maxAge}${secure}`;
}
