// The whole backend against a throwaway Postgres, both sites built and running, and a pretend mailbox.
// Run it with test/run.sh, which starts all of that.
import assert from 'node:assert/strict';
import { createServer as tcp } from 'node:net';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import { SignJWT } from 'jose';
import pg from 'pg';

const { SITE_URL, ADMIN_URL, TEST_DB, SMTP_PORT, STAFF_GATE_SECRET } = process.env;
const { chromium } = createRequire(import.meta.url)('playwright');
const db = new pg.Client({ connectionString: TEST_DB });
const mails = [];
let mailServer, browser;

before(async () => {
  await db.connect();
  mailServer = tcp((s) => {
    let data = null;
    s.write('220 test\r\n');
    s.on('error', () => {});
    s.on('data', (b) => {
      const t = b.toString();
      if (data !== null || /^DATA/i.test(t)) {
        if (data === null) { data = ''; return s.write('354 go\r\n'); }
        data += t;
        if (data.endsWith('\r\n.\r\n')) { mails.push(data); data = null; s.write('250 ok\r\n'); }
      } else if (/^EHLO/i.test(t)) s.write('250-test\r\n250 AUTH PLAIN\r\n');
      else if (/^AUTH/i.test(t)) s.write('235 ok\r\n');
      else if (/^QUIT/i.test(t)) s.end('221 bye\r\n');
      else s.write('250 ok\r\n');
    });
  }).listen(SMTP_PORT);
  await db.query("insert into centre.staff (email, name, role) values ('owner@test.ca','Owner','owner'),('office@test.ca','Office','office'),('teacher@test.ca','Teacher','teacher'),('other@test.ca','Other','teacher')");
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await db.end();
  mailServer.close();
});

const pass = async (email, { key = STAFF_GATE_SECRET, aud = 'avenir-staff-gate', exp = '1h' } = {}) =>
  `as_gate=${await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(email).setAudience(aud).setIssuedAt().setExpirationTime(exp).sign(new TextEncoder().encode(key))}`;

async function call(base, path, { body, cookie, headers = {}, origin = base } = {}) {
  const res = await fetch(base + path, {
    method: body === undefined ? 'GET' : 'POST', redirect: 'manual',
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json', Origin: origin }), ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  return { status: res.status, data, text, cookie: res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; '), setCookie: res.headers.getSetCookie().join('\n') };
}
const site = (path, o) => call(SITE_URL, path, o);
const codeFor = (email) => {
  const m = mails.findLast((x) => x.includes(`To: ${email}`));
  // The code is on a line of its own part; an encoded French or Arabic text part is decoded first
  const parts = [m, ...(m.match(/(?:^[A-Za-z0-9+/=]{20,}\r\n)+/gm) ?? []).map((p) => Buffer.from(p, 'base64').toString())];
  return parts.join('\n').match(/(?:is|est|هو) (\d{6})/)?.[1];
};
/** The emails to one address, decoded: subject and text. */
const decode = (s) => s.replace(/=\r\n/g, '').replace(/((?:=[0-9A-F]{2})+)/g, (x) => Buffer.from(x.replaceAll('=', ''), 'hex').toString());
const lettersTo = (email) => mails.filter((m) => m.includes(`To: ${email}`)).map((m) => {
  const [head, ...rest] = m.split('\r\n\r\n'); const body = rest.join('\n');
  return `${decode(head.replace(/\?=\r\n =\?UTF-8\?Q\?/gi, '').replaceAll('_', ' '))}\n${/base64/i.test(head) ? Buffer.from(body, 'base64').toString() : decode(body)}`;
});
async function family(email) {
  assert.equal((await site('/api/family/code/', { body: { email, language: 'en' } })).status, 200);
  const r = await site('/api/family/verify/', { body: { email, code: codeFor(email), language: 'en' } });
  assert.equal(r.status, 200, r.text);
  return r;
}
const soon = (days) => new Date(Date.now() + days * 864e5).toLocaleDateString('sv-SE', { timeZone: 'America/Toronto' });
const slot = (day) => ([0, 6].includes(new Date(`${day}T12:00:00`).getDay()) ? '11:00' : '18:00');

test('family: account, learner, course, meeting', async (t) => {
  const { cookie, setCookie } = await family('mother@test.ca');
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /Secure/);
  let r = await site('/api/family/dashboard/', { cookie });
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.students, []);

  const child = { fullName: 'Lina A', dateOfBirth: `${new Date().getFullYear() - 10}-01-02`, gender: 'female', isSelf: false };
  const studentId = (await site('/api/family/student/', { cookie, body: child })).data.id;
  assert.ok(studentId);
  const reg = (courseId, id = studentId, c = cookie) => site('/api/family/register/', { cookie: c, body: { courseId, studentId: id } });
  assert.equal((await reg('arabic-language-8-12')).data.error, 'profile_incomplete');
  await site('/api/family/profile/', { cookie, body: { name: 'Mother <b>A</b>', phone: '514 555 0100', language: 'fr' } });
  const before = mails.length;
  r = await reg('arabic-language-8-12');
  assert.equal(r.status, 200, r.text);
  assert.equal(mails.length, before + 2, 'the centre and the family are told');
  const [head, ...rest] = mails.findLast((m) => /^To: centre@test.ca/m.test(m)).split('\r\n\r\n'), coded = rest.join('\r\n\r\n');
  const html = /base64/i.test(head) ? Buffer.from(coded, 'base64').toString() : coded.replace(/=\r\n/g, '').replace(/=3D/g, '=');
  assert.ok(html.includes('Mother &lt;b&gt;') && !html.includes('Mother <b>'), 'typed HTML stays text');
  assert.equal((await reg('arabic-language-8-12')).data.error, 'already_registered');
  assert.equal((await reg('reading-skills-boys-12-14')).data.error, 'not_eligible');
  assert.equal((await reg('foundation-arabic-16-plus')).data.error, 'not_eligible');
  assert.equal((await reg('nothing')).status, 404);
  assert.equal((await site('/api/family/student/', { cookie, body: { ...child, isSelf: true } })).data.error, 'needs_parent');

  await t.test('another family sees and touches nothing of it', async () => {
    const other = (await family('stranger@test.ca')).cookie;
    await site('/api/family/profile/', { cookie: other, body: { name: 'S', phone: '1', language: 'en' } });
    assert.deepEqual((await site('/api/family/dashboard/', { cookie: other })).data.registrations, []);
    assert.equal((await reg('arabic-language-8-12', studentId, other)).status, 404);
    assert.equal((await site('/api/family/student/', { cookie: other, body: { ...child, id: studentId } })).status, 404);
    assert.equal((await site('/api/family/withdraw/', { cookie: other, body: { id: r.data.id } })).status, 409);
  });

  const day = soon(9);
  const book = (c, date = day) => site('/api/family/appointment/', { cookie: c, body: { action: 'book', date, time: slot(date), kind: 'virtual', virtualOption: 'phone' } });
  const booked = await book(cookie);
  assert.equal(booked.status, 200, booked.text);
  assert.equal((await book(cookie, soon(10))).data.error, 'meeting_exists');
  assert.equal((await site('/api/family/appointment/', { cookie, body: { action: 'move', id: booked.data.id, date: soon(-2), time: slot(soon(-2)) } })).data.error, 'slot_passed');
  assert.equal((await site('/api/family/appointment/', { cookie, body: { action: 'move', id: booked.data.id, date: day, time: '03:00' } })).data.error, 'no_such_slot');

  await t.test('two at most in a slot, even all at once', async () => {
    const people = [];
    for (const n of [1, 2, 3, 4]) {
      const c = (await family(`race${n}@test.ca`)).cookie;
      await site('/api/family/profile/', { cookie: c, body: { name: `R${n}`, phone: '1', language: 'en' } });
      people.push(c);
    }
    const all = await Promise.all(people.map((c) => book(c)));
    assert.deepEqual(all.map((x) => x.status).sort(), [200, 409, 409, 409]);
    const s = (await site(`/api/appointments/?date=${day}`)).data.slots.find((x) => x.time === slot(day));
    assert.equal(s.spotsLeft, 0);
  });
  assert.equal((await site('/api/family/appointment/', { cookie, body: { action: 'cancel', id: booked.data.id } })).status, 200);
  assert.equal((await site('/api/family/appointment/', { cookie, body: { action: 'cancel', id: booked.data.id } })).data.error, 'closed');

  await site('/api/family/sign-out/', { cookie, body: {} });
  assert.equal((await site('/api/family/dashboard/', { cookie })).status, 401);
});

test('family sign-in cannot be guessed, flooded or forged', async () => {
  const email = 'target@test.ca';
  await site('/api/family/code/', { body: { email, language: 'en' } });
  const code = codeFor(email);
  const bad = code === '000000' ? '000001' : '000000';
  for (let i = 0; i < 5; i++) assert.equal((await site('/api/family/verify/', { body: { email, code: bad, language: 'en' } })).data.error, 'wrong_code');
  assert.equal((await site('/api/family/verify/', { body: { email, code, language: 'en' } })).data.error, 'wrong_code', 'the right code after five wrong ones');
  for (let i = 0; i < 4; i++) await site('/api/family/code/', { body: { email, language: 'en' }, headers: { 'cf-connecting-ip': `9.9.9.${i}` } });
  assert.equal((await site('/api/family/code/', { body: { email, language: 'en' }, headers: { 'cf-connecting-ip': '8.8.8.8' } })).status, 429);
  assert.equal((await site('/api/family/code/', { body: { email: 'x@test.ca', language: 'en' }, origin: 'https://evil.example' })).status, 403);
  assert.equal((await site('/api/family/dashboard/', { cookie: 'as_family=made-up' })).status, 401);
  const used = 'used@test.ca';
  await family(used);
  assert.equal((await site('/api/family/verify/', { body: { email: used, code: codeFor(used), language: 'en' } })).data.error, 'wrong_code', 'a code works once');
});

test('Google: a made-up return is refused, keys missing sends back', async () => {
  const go = await fetch(`${SITE_URL}/api/family/google/`, { redirect: 'manual' });
  const to = new URL(go.headers.get('location'));
  assert.equal(to.host, 'accounts.google.com');
  assert.equal(to.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(to.searchParams.get('redirect_uri'), `${SITE_URL}/api/family/google/callback/`);
  const back = await fetch(`${SITE_URL}/api/family/google/callback/?code=x&state=y`, { redirect: 'manual', headers: { Cookie: go.headers.getSetCookie()[0].split(';')[0] } });
  assert.match(back.headers.get('location'), /google=failed/);
  assert.doesNotMatch(back.headers.getSetCookie().join(), /as_family=/);
});

test('registering takes an account: the old form is closed and sends to it', async () => {
  const old = await fetch(`${SITE_URL}/register-now/`, { redirect: 'manual' });
  assert.equal(old.status, 307);
  assert.match(old.headers.get('location'), /\/family\/register\/$/);
  const before = mails.length;
  assert.equal((await site('/api/send-email/', { body: { type: 'registration', email: 'father@test.ca', phone: '514', students: [{ fullName: 'Omar' }] } })).status, 400);
  assert.equal(mails.length, before);
  assert.equal(Number((await db.query("select count(*) from centre.accounts where email = 'father@test.ca'")).rows[0].count), 0);
  // with an account it is one step, and the staff side has it at once (read further down)
  const { cookie } = await family('father@test.ca');
  await site('/api/family/profile/', { cookie, body: { name: 'Father', phone: '514 555 0111', language: 'ar' } });
  const studentId = (await site('/api/family/student/', { cookie, body: { fullName: 'Omar', dateOfBirth: `${new Date().getFullYear() - 11}-02-03`, gender: 'male', isSelf: false } })).data.id;
  assert.equal((await site('/api/family/register/', { cookie, body: { courseId: 'chess-beginners-9-14', studentId } })).status, 200);
});

test('the Arabic class form is kept, once', async () => {
  const one = async (q) => Number((await db.query(q)).rows[0].count);
  const ask = { submissionId: 'sub-1', program: 'arabic-non-speakers-16', learner: { level: 'none' }, day: 'sun', contact: { name: 'Sam', replyBy: 'phone', phone: '+15145550123' }, consent: { given: true }, language: 'en' };
  assert.equal((await site('/api/class-request/', { body: ask })).status, 200);
  assert.equal(await one("select count(*) from centre.registrations where source = 'learn-arabic'"), 1);
});

test('the public site holds no admin route', async () => {
  for (const p of ['/api/admin/session/', '/api/admin/do/', '/api/admin/passkey/', '/admin/']) assert.equal((await site(p)).status, 404, p);
});

test('admin: nothing without the gate, the passkey and the role', async (t) => {
  const admin = async (path, who, o = {}) => call(ADMIN_URL, path, { ...o, cookie: typeof who === 'string' ? await pass(who) : await who });
  const p = '/api/admin/session/', gate = (body) => call(ADMIN_URL, '/api/admin/gate/', { body });
  assert.equal((await admin(p)).data.error, 'gate', 'no pass');
  assert.equal((await admin('/api/admin/do/', undefined, { body: { action: 'overview' } })).data.error, 'gate');
  assert.equal((await admin(p, pass('owner@test.ca', { key: 'x'.repeat(40) }))).data.error, 'gate', 'signed by someone else');
  assert.equal((await admin(p, pass('owner@test.ca', { aud: 'another-use' }))).data.error, 'gate', 'for another use');
  assert.equal((await admin(p, pass('owner@test.ca', { exp: Math.floor(Date.now() / 1000) - 60 }))).data.error, 'gate', 'expired');
  // the emailed code: the same answer for a stranger, who gets no email
  const known = await gate({ email: 'Owner@test.ca', language: 'en' }), unknown = await gate({ email: 'nobody@test.ca', language: 'en' });
  assert.deepEqual([known.status, known.data], [unknown.status, unknown.data]);
  for (let i = 0; i < 40 && !lettersTo('owner@test.ca').length; i++) await new Promise((r) => setTimeout(r, 100));
  const code = codeFor('owner@test.ca');
  assert.match(code, /^\d{6}$/);
  assert.equal(lettersTo('nobody@test.ca').length, 0);
  assert.equal((await gate({ email: 'owner@test.ca', code: code === '000000' ? '111111' : '000000' })).data.error, 'wrong_code');
  assert.equal((await gate({ email: 'nobody@test.ca', code })).data.error, 'wrong_code');
  const opened = await gate({ email: 'owner@test.ca', code });
  assert.match(opened.setCookie, /as_gate=.*HttpOnly; SameSite=Strict/);
  assert.equal((await gate({ email: 'owner@test.ca', code })).data.error, 'wrong_code', 'a code works once');
  assert.equal((await admin(p, Promise.resolve(opened.cookie))).data.email, 'owner@test.ca');
  assert.equal((await admin(p, 'nobody@test.ca')).data.error, 'not_staff');
  assert.deepEqual((await admin(p, 'owner@test.ca')).data, { name: 'Owner', email: 'owner@test.ca', role: 'owner', passkeys: 0, signedIn: false });
  assert.equal((await admin('/api/admin/do/', 'owner@test.ca', { body: { action: 'overview' } })).status, 401, 'the gate alone is not enough');

  /** A person with a real browser and a pretend fingerprint reader. */
  async function person(email) {
    const context = await browser.newContext();
    const step = { name: 'as_gate', value: (await pass(email)).slice(8), url: ADMIN_URL };
    await context.addCookies([step]);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('WebAuthn.enable');
    await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
    await page.goto(`${ADMIN_URL}/api/admin/session/`);
    const key = (purpose) => page.evaluate(async (purpose) => {
      const post = (b) => fetch('/api/admin/passkey/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ purpose, ...b }) }).then((r) => r.json());
      const o = await post({});
      if (o.error) return o;
      const c = purpose === 'register'
        ? await navigator.credentials.create({ publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(o) })
        : await navigator.credentials.get({ publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(o) });
      const out = await post({ response: c.toJSON(), label: 'Test phone' });
      const again = await post({ response: c.toJSON() });
      return { ...out, replay: again.error };
    }, purpose);
    const act = (action, input = {}) => page.evaluate(async ([action, input]) => {
      const r = await fetch('/api/admin/do/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, input }) });
      return { status: r.status, ...(await r.json()) };
    }, [action, input]);
    const ok = async (action, input) => { const r = await act(action, input); assert.equal(r.status, 200, `${action}: ${r.error}`); return r.data; };
    return { context, step, key, act, ok };
  }
  const owner = await person('owner@test.ca');
  assert.deepEqual(await owner.key('register'), { ok: true, replay: 'try_again' });
  await owner.ok('overview');
  const thief = await person('owner@test.ca'); // the mailbox is stolen, the phone is not
  assert.equal((await thief.key('register')).error, 'passkey_exists');
  assert.equal((await thief.act('overview')).status, 401);
  await owner.context.clearCookies();
  assert.equal((await owner.act('overview')).error, 'gate');
  await owner.context.addCookies([owner.step]);
  assert.equal((await owner.act('overview')).status, 401);
  assert.deepEqual(await owner.key('sign-in'), { ok: true, replay: 'try_again' });
  await owner.ok('overview');

  const [office, teacher, other] = await Promise.all(['office', 'teacher', 'other'].map((n) => person(`${n}@test.ca`)));
  for (const x of [office, teacher, other]) assert.equal((await x.key('register')).ok, true);

  await t.test('from a registration to a class, attendance, notes and money, seen by the family', async () => {
    const names = await office.ok('staff.names');
    const classId = (await office.ok('classes.save', { title: 'Arabic 8-12', courseId: 'arabic-language-8-12', teacherId: names.find((n) => n.name === 'Teacher').id, room: '2', capacity: 1, priceCents: 1500 })).id;
    const today = soon(-1);
    assert.equal((await office.ok('sessions.add', { classId, from: today, to: soon(20), weekdays: [0, 1, 2, 3, 4, 5, 6], starts: '18:00', ends: '20:00' })).added, 22);
    const list = await office.ok('registrations.list', {});
    const lina = list.find((r) => r.studentName === 'Lina A');
    const placed = await office.ok('registrations.place', { id: lina.id, classId });
    assert.equal((await office.act('registrations.place', { id: list.find((r) => r.contactName === 'Father').id, classId })).error, 'class_full');
    // a family that changes its own details changes them on the staff side too, sign-ups included
    const dad = await family('father@test.ca');
    await site('/api/family/profile/', { cookie: dad.cookie, body: { name: 'Father B', phone: '514 555 0222', language: 'ar' } });
    const now = (await office.ok('registrations.list', {})).find((r) => r.studentName === 'Omar');
    assert.deepEqual([now.contactName, now.contactPhone], ['Father B', '514 555 0222']);
    const sam = list.find((r) => r.contactName === 'Sam');
    assert.equal((await office.act('registrations.place', { id: sam.id, classId })).error, 'invalid:email');

    const c = await teacher.ok('classes.get', { id: classId });
    assert.equal(c.students.length, 1);
    const marks = [{ studentId: placed.studentId, mark: 'late' }];
    // Placed today: yesterday's class is not hers, so nothing is missing and it cannot be marked or charged...
    assert.equal(c.sessions[0].enrolled, 0);
    assert.deepEqual((await teacher.ok('overview')).attendanceMissing, []);
    assert.equal((await teacher.act('attendance.save', { sessionId: c.sessions[0].id, marks })).status, 404);
    // ...unless the centre says, when placing her, that she already came then.
    await office.ok('registrations.place', { id: lina.id, classId, since: c.sessions[0].date });
    assert.equal((await teacher.ok('overview')).attendanceMissing.length, 1);
    await teacher.ok('attendance.save', { sessionId: c.sessions[0].id, marks });
    assert.equal((await teacher.act('attendance.save', { sessionId: c.sessions.at(-1).id, marks })).error, 'closed', 'a class to come');
    await teacher.ok('notes.add', { classId, studentId: placed.studentId, body: 'Reads well.', shared: true });
    await teacher.ok('notes.add', { classId, studentId: placed.studentId, body: 'STAFF ONLY', shared: false });
    await teacher.ok('sessions.update', { id: c.sessions.at(-1).id, cancelled: true, note: 'Holiday' });
    assert.equal((await teacher.act('sessions.update', { id: c.sessions.at(-1).id, room: '9' })).error, 'not_allowed');
    assert.equal(c.students[0].dateOfBirth, null);
    assert.equal(c.priceCents, null);
    await office.ok('announcements.add', { classId, texts: { fr: { title: 'Apportez le livre', body: 'Page 3' } } });
    assert.equal((await office.act('announcements.add', { texts: {} })).error, 'invalid:texts');
    await office.ok('money.add', { accountId: placed.accountId, kind: 'charge', cents: 15000, date: today, description: '10 sessions' });
    const paid = await office.ok('money.add', { accountId: placed.accountId, kind: 'payment', cents: 5000, date: today, method: 'cash' });
    await office.ok('money.add', { accountId: placed.accountId, kind: 'payment', cents: 2500, date: today, method: 'e-transfer' });
    await office.ok('money.void', { id: paid.id, voided: true });

    const { cookie } = await family('mother@test.ca');
    const seen = await site('/api/family/dashboard/', { cookie });
    assert.equal(seen.data.registrations[0].status, 'placed');
    assert.equal(seen.data.classes[0].teacher, 'Teacher');
    assert.equal(seen.data.attendance[0].mark, 'late');
    assert.equal(seen.data.announcements[0].texts.fr.title, 'Apportez le livre');
    assert.equal(seen.data.sessions.at(-1).cancelled, true);
    assert.equal(seen.data.money.balanceCents, 15000 + 1500 - 2500);
    assert.deepEqual(seen.data.notes.map((n) => n.body), ['Reads well.']);
    assert.ok(!seen.text.includes('STAFF ONLY'));
    assert.equal((await site('/api/family/student/', { cookie, body: { id: placed.studentId, fullName: 'X', dateOfBirth: '2016-01-01', gender: 'female', isSelf: false } })).data.error, 'ask_centre');

    // A brother joins: 10% less from the next class on. Absent or cancelled costs nothing, and a price change never touches the past.
    const owes = async () => (await office.ok('families.get', { id: placed.accountId })).money.balanceCents;
    const brother = (await office.ok('students.save', { accountId: placed.accountId, fullName: 'Adam A' })).id;
    const chess = (await office.ok('classes.save', { title: 'Chess' })).id;
    await office.ok('enrolments.set', { classId: chess, studentId: brother, active: true });
    await office.ok('classes.save', { id: classId, priceCents: 2000 });
    assert.equal(await owes(), 14000);
    await teacher.ok('attendance.save', { sessionId: c.sessions[1].id, marks: [{ studentId: placed.studentId, mark: 'present' }] });
    assert.equal(await owes(), 15800);
    await teacher.ok('sessions.update', { id: c.sessions[1].id, cancelled: true });
    assert.equal(await owes(), 14000);
    await teacher.ok('sessions.update', { id: c.sessions[1].id, cancelled: false });
    await teacher.ok('attendance.save', { sessionId: c.sessions[1].id, marks: [{ studentId: placed.studentId, mark: 'absent' }] });
    assert.equal(await owes(), 14000);

    // She leaves and comes back: the old day keeps its mark, can be corrected, and is not missing.
    for (const active of [false, true]) await office.ok('enrolments.set', { classId, studentId: placed.studentId, active });
    assert.deepEqual((await teacher.ok('overview')).attendanceMissing, []);
    await teacher.ok('attendance.save', { sessionId: c.sessions[0].id, marks });
    assert.equal(await owes(), 14000);

    // Emails wait out the time to undo: a place once (not again after the undone removal), the cancelled day with its reason,
    // and nothing for the day cancelled and put back.
    const next = c.sessions[2].id;
    await teacher.ok('sessions.update', { id: next, cancelled: true });
    await teacher.ok('sessions.update', { id: next, cancelled: false });
    await new Promise((r) => setTimeout(r, 12_000));
    const letters = () => lettersTo('mother@test.ca').filter((m) => /Arabic 8-12/.test(m));
    assert.equal(letters().length, 2, letters().join('\n-----\n'));
    assert.ok(letters().some((m) => /Lina A/.test(m) && /avenirsouriant\.com\/family/.test(m)));
    assert.ok(letters().some((m) => /Holiday/.test(m)));
    // Put back after the email went out: they are told that too.
    await teacher.ok('sessions.update', { id: c.sessions.at(-1).id, cancelled: false });
    await new Promise((r) => setTimeout(r, 12_000));
    assert.equal(letters().length, 3);
    assert.ok(!/Holiday/.test(letters().at(-1)));

    const planned = await office.ok('meetings.book', { accountId: placed.accountId, date: soon(15), time: slot(soon(15)), kind: 'in-person' });
    await office.ok('meetings.change', { id: planned.id, to: 'cancel' });

    assert.equal((await other.act('classes.get', { id: classId })).status, 404, "another teacher's class");
    assert.equal((await other.act('attendance.save', { sessionId: c.sessions[0].id, marks })).status, 404);
    for (const a of ['registrations.list', 'families.list', 'money.add', 'meetings.book', 'announcements.add', 'staff.list', 'audit.list']) assert.equal((await teacher.act(a)).error, 'not_allowed', a);
    for (const a of ['staff.list', 'staff.save', 'audit.list']) assert.equal((await office.act(a)).error, 'not_allowed', a);

    await office.ok('families.save', { id: placed.accountId, email: 'new@test.ca' });
    assert.equal((await site('/api/family/dashboard/', { cookie })).status, 401, 'a changed address signs the old holder out');
    assert.equal((await office.ok('families.get', { id: placed.accountId })).notes.length, 2);
  });

  await t.test('papers: forms, a filled one, the attendance sheet and the list for Excel', async () => {
    const get = async (who, q) => {
      const r = await who.context.request.get(`${ADMIN_URL}/api/admin/paper/?${q}`);
      return { status: r.status(), body: await r.body(), text: await r.text() };
    };
    assert.equal((await call(ADMIN_URL, '/api/admin/paper/?kind=idea&lang=fr')).data.error, 'gate');
    const typed = { contactName: '=Mona <b>', email: 'mona@test.ca', contactPhone: '514 555-0000', language: 'ar', studentName: 'سارة', dateOfBirth: '2017-03-04', gender: 'female', relationship: 'Aunt', payment: 'Cash', courseId: 'arabic-language-8-12', courseTitle: 'Arabic' };
    const { id } = await office.ok('registrations.add', typed);
    const row = (await office.ok('registrations.list', {})).find((r) => r.id === id);
    assert.deepEqual([row.source, row.studentName, row.dateOfBirth, row.status], ['staff', 'سارة', '2017-03-04', 'new']);
    assert.equal((await teacher.act('registrations.add', typed)).error, 'not_allowed');
    const filled = await get(office, `kind=registration&lang=fr&id=${id}`);
    assert.match(filled.text, /سارة/); assert.match(filled.text, /&#60;b&#62;/); assert.doesNotMatch(filled.text, /Mona <b>/); assert.match(filled.text, /✕<\/i>Argent comptant/); assert.match(filled.text, /✕<\/i>Autre\s: Aunt/);
    const csv = await get(office, 'kind=list&lang=fr');
    const sheet = csv.body.toString('utf16le');
    assert.equal(sheet.charCodeAt(0), 0xfeff); assert.match(sheet, /"'=Mona <b>"/); assert.match(sheet, /سارة/);
    const [mine] = await teacher.ok('classes.list');
    assert.match((await get(teacher, `kind=attendance&lang=en&id=${mine.id}`)).text, /Lina A/);
    assert.equal((await get(other, `kind=attendance&lang=en&id=${mine.id}`)).status, 404, "another teacher's class");
    for (const q of ['kind=registration&lang=en', `kind=registration&lang=en&id=${id}`, 'kind=list&lang=en']) assert.equal((await get(teacher, q)).status, 403, q);
    assert.equal((await get(office, 'kind=registration&lang=en&id=1')).status, 400);
    assert.match(JSON.stringify(await owner.ok('audit.list')), /paper.list/);
    // each paper fits on its sheets; `FORMS_DIR=public/forms test/run.sh` writes the blank ones again after a change of courses or words
    const context = await browser.newContext({ bypassCSP: true, storageState: await office.context.storageState() }), page = await context.newPage();
    for (const [q, most] of [['kind=registration', 1], ['kind=idea', 2], [`kind=registration&id=${id}`, 1], [`kind=attendance&id=${mine.id}`, 1]]) for (const lang of ['en', 'fr', 'ar']) {
      await page.goto(`${ADMIN_URL}/api/admin/paper/?${q}&lang=${lang}`);
      const blankOne = !q.includes('&'), dir = process.env.FORMS_DIR;
      if (dir) await page.addStyleTag({ url: 'https://fonts.googleapis.com/css2?family=Literata:wght@600&family=Noto+Naskh+Arabic:wght@600&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=block' }).then(() => page.evaluate(() => document.fonts.ready));
      const pdf = await page.pdf({ preferCSSPageSize: true, ...(dir && { path: blankOne ? `${dir}/avenir-${q.slice(5)}-${lang}.pdf` : `/tmp/avenir-${q.split('&')[0].slice(5)}-filled-${lang}.pdf` }) });
      assert.ok((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length <= most, `${q} ${lang} is longer than ${most} page`);
    }
    await context.close();
  });

  const team = await owner.ok('staff.list');
  assert.equal((await owner.act('staff.save', { id: team.find((s) => s.role === 'owner').id, active: false })).error, 'yourself');
  await owner.ok('staff.save', { id: team.find((s) => s.name === 'Other').id, active: false });
  assert.equal((await other.act('overview')).error, 'not_staff', 'out at once');
  const log = JSON.stringify(await owner.ok('audit.list'));
  assert.match(log, /money.add/);
  assert.doesNotMatch(log, /STAFF ONLY|Reads well/, 'the log holds no contents');
});

test('the public login of the database cannot read staff matters', async () => {
  const c = new pg.Client({ connectionString: process.env.TEST_SITE_DB });
  await c.connect();
  for (const q of ['centre.staff', 'centre.staff_passkeys', 'centre.staff_sessions', 'centre.audit_log', 'centre.notes']) await assert.rejects(c.query(`select * from ${q}`), /permission denied/, q);
  await assert.rejects(c.query('select staff_note from centre.registrations'), /permission denied/);
  await assert.rejects(c.query('delete from centre.money'), /permission denied/);
  await c.end();
});
