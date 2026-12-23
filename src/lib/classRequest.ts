/** Registrations from the Arabic class page (public/learn-arabic/index.html). */

const LEVELS: Record<string, string> = {
  none: 'None, not one letter',
  some: 'Knows a few letters',
  speak: 'Understands or speaks, does not read',
  read: 'Reads slowly',
};
const ADULT_DAYS: Record<string, string> = {
  sun: "Sundays, men's class, 6:00 to 8:00 PM",
  thu: "Thursdays, women's class, 6:00 to 8:00 PM",
  no: 'Their class day does not work. Please suggest something else.',
};
const CHILD_DAYS: Record<string, string> = {
  wk: 'Monday to Friday',
  fri: 'Fridays only (ages 8–14)',
  other: 'Another time',
};
const LANGUAGES: Record<string, string> = { en: 'English', fr: 'French', ar: 'Arabic' };

export interface ClassRequest {
  submissionId: string;
  forChild: boolean;
  name: string;
  phone?: string;
  email?: string;
  /** Label and value, in the order the centre reads them. */
  rows: [string, string][];
  suspicious: boolean;
}

const pick = (map: Record<string, string>, key: unknown) =>
  typeof key === 'string' && Object.hasOwn(map, key) ? map[key] : undefined;
/** One line of text: no line breaks, so nothing typed can add an email header. */
const line = (value: unknown, max: number) =>
  typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f\s]+/g, ' ').trim().slice(0, max) : '';

/** Checks everything again on the server. Returns null when the request is not a valid registration. */
export function parseClassRequest(input: unknown): ClassRequest | null {
  if (!input || typeof input !== 'object') return null;
  const b = input as Record<string, unknown>;
  const learner = (b.learner ?? {}) as Record<string, unknown>;
  const contact = (b.contact ?? {}) as Record<string, unknown>;
  const consent = (b.consent ?? {}) as Record<string, unknown>;
  const source = (b.source ?? {}) as Record<string, unknown>;

  const forChild = b.program === 'youth-arabic-6-14';
  if (!forChild && b.program !== 'arabic-non-speakers-16') return null;
  if (consent.given !== true) return null;

  const submissionId = line(b.submissionId, 64);
  const name = line(contact.name, 120);
  const level = pick(LEVELS, learner.level);
  if (!submissionId || name.length < 2 || !level) return null;

  let phone: string | undefined;
  let email: string | undefined;
  if (contact.replyBy === 'phone') {
    phone = line(contact.phone, 20);
    if (!/^\+\d{8,15}$/.test(phone)) return null;
  } else {
    email = line(contact.email, 254);
    if (!/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;.]{2,}$/.test(email)) return null;
  }

  let day: string | undefined;
  const rows: [string, string][] = [];
  if (forChild) {
    const age = Number(learner.age);
    if (!Number.isInteger(age) || age < 6 || age > 14) return null;
    const days = Array.isArray(b.days) ? [...new Set(b.days)].map((d) => pick(CHILD_DAYS, d)) : [];
    if (!days.length || days.some((d) => !d)) return null;
    day = days.join(', ');
    rows.push(['Course', 'Youth Arabic Immersion, ages 6 to 14'], ['Learner', `Their child, ${age} years old`]);
  } else {
    day = pick(ADULT_DAYS, b.day);
    if (!day) return null;
    rows.push(['Course', 'Arabic for Non-Speakers, ages 16+'], ['Learner', 'The person who wrote, 16 or older']);
  }

  rows.push(['Level', level], ['Day', day], [forChild ? 'Parent' : 'Name', name]);
  rows.push(phone ? ['Reply by phone', phone] : ['Reply by email', email!]);
  rows.push(['Language', pick(LANGUAGES, b.language) ?? 'Not given']);
  const from = [line(source.utm_source, 60), line(source.utm_campaign, 60), line(source.ref_host, 80)].filter(Boolean);
  if (from.length) rows.push(['Came from', from.join(', ')]);
  rows.push(['Agreed to be contacted', line(consent.at, 40) || 'Yes']);

  return { submissionId, forChild, name, phone, email, rows, suspicious: b.spam === true };
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function classRequestEmail(r: ClassRequest) {
  const subject = `${r.suspicious ? '[Possible spam] ' : ''}Arabic class registration — ${r.name}`;
  const reply = r.phone
    ? `<a href="tel:${r.phone}" style="color:#0000EE">Call <bdi dir="ltr">${r.phone}</bdi></a>`
    : `<a href="mailto:${escapeHtml(r.email!)}" style="color:#0000EE">Write to <bdi dir="ltr">${escapeHtml(r.email!)}</bdi></a>`;
  const cell = 'padding:10px 14px;border-bottom:1px solid #eeeeee;text-align:left;vertical-align:top;';
  const html = `<!doctype html><html><body style="margin:0;padding:20px 10px;background:#f2f4f6;font-family:Helvetica,Arial,sans-serif;color:#000000">
<table align="center" width="600" style="max-width:600px;background:#ffffff;border-collapse:collapse"><tbody><tr><td style="padding:30px">
<h1 style="margin:0 0 8px;font-size:22px;line-height:28px">New Arabic class registration</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:24px;color:#555555">From the page avenirsouriant.com/learn-arabic. They were told the centre will contact them to confirm the day and the first session.</p>
<table width="100%" style="border-collapse:collapse;border:1px solid #e5e5e5;font-size:14px"><tbody>${r.rows
    .map(([k, v]) => `<tr><td style="${cell}width:170px;font-weight:600;color:#495057">${escapeHtml(k)}</td><td dir="auto" style="${cell}">${escapeHtml(v)}</td></tr>`)
    .join('')}</tbody></table>
<p style="margin:24px 0 0;font-size:16px;font-weight:600">${reply}</p>
</td></tr></tbody></table></body></html>`;
  const text = r.rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  return { subject, html, text };
}
