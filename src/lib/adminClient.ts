import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import type { AdminActions } from '@/server/admin/actions';

/** The server refused: `code` is one of the short codes in docs/BACKEND.md. */
export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string) {
    super(code);
  }
}

export async function post<T>(url: string, body: unknown = {}): Promise<T> {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'unavailable');
  return data as T;
}

/** admin('registrations.list', { status: 'new' }) — the answer has the type of that action. */
export async function admin<A extends keyof AdminActions>(action: A, input: Record<string, unknown> = {}): Promise<Awaited<ReturnType<AdminActions[A]['run']>>> {
  return (await post<{ data: Awaited<ReturnType<AdminActions[A]['run']>> }>('/api/admin/do/', { action, input })).data;
}

/** Call from a click: the browser then shows the fingerprint or face prompt. Throws NotAllowedError when the person cancels. */
export async function passkey(purpose: 'register' | 'sign-in', label = ''): Promise<void> {
  const response = purpose === 'register'
    ? await startRegistration({ optionsJSON: await post('/api/admin/passkey/', { purpose }) })
    : await startAuthentication({ optionsJSON: await post('/api/admin/passkey/', { purpose }) });
  await post('/api/admin/passkey/', { purpose, response, label });
}
