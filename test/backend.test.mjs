// The whole backend against a throwaway Postgres, both sites built and running, and a pretend mailbox.
// Run it with test/run.sh, which starts all of that.
import { invitation } from './invite.mjs';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createServer as http } from 'node:http';
import { createServer as tcp } from 'node:net';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import pg from 'pg';

const { SITE_URL, ADMIN_URL, TEST_DB, SMTP_PORT, GOOGLE_PORT, STAFF_GATE_SECRET } = process.env;
const { chromium } = createRequire(import.meta.url)('playwright');
const db = new pg.Client({ connectionString: TEST_DB });
const mails = [];
let mailServer, googleServer, browser;
const google = await generateKeyPair('RS256');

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
  const keys = JSON.stringify({ keys: [{ ...(await exportJWK(google.publicKey)), alg: 'RS256', use: 'sig', kid: 'test' }] });
  googleServer = http((_q, r) => { r.setHeader('Content-Type', 'application/json'); r.end(keys); }).listen(GOOGLE_PORT);
  await db.query("insert into centre.staff (email, name, role) values ('owner@test.ca','Owner','owner'),('office@test.ca','Office','office'),('teacher@test.ca','Teacher','teacher'),('other@test.ca','Other','teacher')");
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await db.end();
  mailServer.close();
  googleServer.close();
});

/** What Google hands back: signed by its key, for this site and this visit. */
const idToken = (email, nonce, { key = google.privateKey, aud = 'id', iss = 'https://accounts.google.com', verified = true, exp = '1h' } = {}) =>
  new SignJWT({ email, nonce, email_verified: verified }).setProtectedHeader({ alg: 'RS256', kid: 'test' }).setSubject(email).setAudience(aud).setIssuer(iss).setIssuedAt().setExpirationTime(exp).sign(key);
/** The numbers an authenticator app shows, worked out here on its own. */
function appCode(key, later = 0) {
  const bits = [...key].map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join('');
  const step = Buffer.alloc(8);
  step.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + later));
  const mac = createHmac('sha1', Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)))).update(step).digest(), at = mac[19] & 15;
  return String(((mac.readUInt32BE(at) & 0x7fffffff) % 1e6)).padStart(6, '0');
}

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
const decode = (s) => s.replace(/=\r\n/g, '').replace(/((?:=[0-9A-F]{2})+)/g, (x) => Buffer.from(x.replaceAll('=', ''), 'hex').toString());
/** An email as a person reads it: its headers, its text and its HTML, decoded. Every one carries the picture of the centre. */
const read = (m) => {
  const cut = m.indexOf('\r\n\r\n'), out = { head: decode(m.slice(0, cut).replace(/\?=\r\n =\?UTF-8\?Q\?/gi, '').replaceAll('_', ' ')), text: '', html: '' };
  assert.match(m, /Content-Id: <as-head>/i, 'the picture is attached');
  for (const part of m.split(/\r\n--[^\r\n]+/)) {
    const at = part.indexOf('\r\n\r\n'), head = part.slice(0, at), body = part.slice(at + 4), kind = /Content-Type: text\/(plain|html)/i.exec(head)?.[1];
    if (kind) out[kind === 'html' ? 'html' : 'text'] = /base64/i.test(head) ? Buffer.from(body, 'base64').toString() : decode(body);
  }
  return out;
};
const codeFor = (email) => read(mails.findLast((x) => x.includes(`To: ${email}`))).text.match(/(?:is|est|هو) (\d{6})/)?.[1];
/** The emails to one address: subject and text. */
const lettersTo = (email) => mails.filter((m) => m.includes(`To: ${email}`)).map(read).map((m) => `${m.head}\n${m.text || m.html}`);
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
  const { html } = read(mails.findLast((m) => /^To: centre@test.ca/m.test(m)));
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
  assert.equal((await site('/api/family/verify/', { body: { email, code, language: 'en' } })).data.error, 'code_over', 'the right code after five wrong ones');
  for (let i = 0; i < 4; i++) await site('/api/family/code/', { body: { email, language: 'en' }, headers: { 'cf-connecting-ip': `9.9.9.${i}` } });
  assert.equal((await site('/api/family/code/', { body: { email, language: 'en' }, headers: { 'cf-connecting-ip': '8.8.8.8' } })).status, 429);
  assert.equal((await site('/api/family/code/', { body: { email: 'x@test.ca', language: 'en' }, origin: 'https://evil.example' })).status, 403);
  assert.equal((await site('/api/family/dashboard/', { cookie: 'as_family=made-up' })).status, 401);
  const used = 'used@test.ca';
  await family(used);
  assert.equal((await site('/api/family/verify/', { body: { email: used, code: codeFor(used), language: 'en' } })).data.error, 'code_over', 'a code works once');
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

test('the public site holds no admin route', async () => {
  for (const p of ['/api/admin/session/', '/api/admin/do/', '/api/admin/google/', '/api/admin/google/callback/', '/api/admin/code/', '/api/admin/password/', '/api/admin/join/', '/admin/']) assert.equal((await site(p)).status, 404, p);
});

test('admin: nothing without Google, the authenticator and the role', async (t) => {
  const p = '/api/admin/session/';
  assert.deepEqual((await call(ADMIN_URL, p)).data, { step: 'google' });
  assert.equal((await call(ADMIN_URL, '/api/admin/do/', { body: { action: 'overview' } })).status, 401);
  /** Step 1 by hand: to Google and back, with whatever Google is made to say. */
  async function toGoogle(email, o = {}) {
    const go = await fetch(`${ADMIN_URL}/api/admin/google/`, { redirect: 'manual' });
    const q = new URL(go.headers.get('location')).searchParams, cookie = go.headers.getSetCookie()[0].split(';')[0];
    assert.equal(q.get('redirect_uri'), `${ADMIN_URL}/api/admin/google/callback/`);
    return call(ADMIN_URL, '/api/admin/google/callback/', { cookie: o.cookie ?? cookie, body: { token: await idToken(email, o.nonce ?? q.get('nonce'), o), state: o.state ?? q.get('state') } });
  }
  const stranger = (await generateKeyPair('RS256')).privateKey;
  for (const [why, o] of Object.entries({ 'signed by someone else': { key: stranger }, 'for another site': { aud: 'other' }, 'not from Google': { iss: 'https://evil.test' }, 'an address Google did not check': { verified: false }, 'an old visit': { nonce: 'x' }, 'another state': { state: 'x' }, 'no visit': { cookie: 'as_admin_google=' }, expired: { exp: Math.floor(Date.now() / 1000) - 600 } }))
    assert.deepEqual([(await toGoogle('owner@test.ca', o)).data], [{ error: 'google' }], why);
  assert.equal((await toGoogle('nobody@test.ca')).data.error, 'not_staff');
  const half = await toGoogle('owner@test.ca');
  assert.equal(half.data.ok, true);
  assert.match(half.setCookie, /as_admin_half=[^;]+; Path=\/; HttpOnly; SameSite=Strict/);
  assert.equal((await call(ADMIN_URL, '/api/admin/do/', { cookie: half.cookie, body: { action: 'overview' } })).status, 401, 'Google alone is not enough');
  const forged = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject('owner@test.ca').setAudience('as_admin_half').setExpirationTime('1h').sign(new TextEncoder().encode('x'.repeat(40)));
  assert.deepEqual((await call(ADMIN_URL, p, { cookie: `as_admin_half=${forged}` })).data, { step: 'google' });
  const trustAsHalf = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject('owner@test.ca').setAudience('as_admin_trust').setExpirationTime('1h').sign(new TextEncoder().encode(STAFF_GATE_SECRET));
  assert.deepEqual((await call(ADMIN_URL, p, { cookie: `as_admin_half=${trustAsHalf}` })).data, { step: 'google' }, 'a trusted device still needs Google');

  /** A person with a real browser, the staff site's own screens, a pretend Google and an authenticator app. */
  async function person(email, key) {
    const context = await browser.newContext(), page = await context.newPage();
    page.setDefaultTimeout(8000);
    // the browser follows our redirect by itself, so the pretend Google answers in its place, one step earlier
    await page.route('**/api/admin/google/', async (r) => {
      const went = await r.fetch({ maxRedirects: 0 }), q = new URL(went.headers().location).searchParams;
      await r.fulfill({ status: 302, headers: { 'set-cookie': went.headers()['set-cookie'], location: `${q.get('redirect_uri')}#state=${q.get('state')}&id_token=${await idToken(email, q.get('nonce'))}` } });
    });
    const me = { context, page, key };
    me.google = async () => { await page.goto(`${ADMIN_URL}/`); await page.locator('.staff-google').click(); };
    me.type = async (code) => { await page.locator('#gate').fill(code); };
    me.inside = () => page.locator('nav').first().waitFor();
    me.act = (action, input = {}) => page.evaluate(async ([action, input]) => {
      const r = await fetch('/api/admin/do/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, input }) });
      return { status: r.status, ...(await r.json()) };
    }, [action, input]);
    me.ok = async (action, input) => { const r = await me.act(action, input); assert.equal(r.status, 200, `${action}: ${r.error}`); return r.data; };
    me.setUp = async () => {
      await me.google();
      me.key = (await page.locator('.staff-key').textContent()).replaceAll(' ', '');
      assert.match(await page.locator('.staff-qr').getAttribute('src'), /^data:image\/svg/);
      await me.type(appCode(me.key));
      await me.inside();
      return me;
    };
    return me;
  }
  const owner = await (await person('owner@test.ca')).setUp();
  await owner.ok('overview');
  assert.doesNotMatch(JSON.stringify((await db.query('select * from centre.staff_totp')).rows), new RegExp(owner.key), 'the key lies sealed');

  // another device: Google, then the numbers; used ones and wrong ones are refused
  const second = await person('owner@test.ca');
  await second.google();
  await second.page.locator('#gate').waitFor();
  assert.equal(await second.page.locator('.staff-key').count(), 0, 'the key is shown once only');
  await second.type(appCode(owner.key));
  await second.page.locator('.field-error').waitFor();
  assert.equal((await second.act('overview')).status, 401);
  await second.type(appCode(owner.key, 1));
  await second.inside();
  // the same device again: Google alone, for 30 days
  await second.page.evaluate(() => fetch('/api/admin/sign-out/', { method: 'POST' }));
  assert.equal((await second.act('overview')).status, 401);
  await second.google();
  await second.inside();

  // the other way in: an address and a password, set only through the mailbox, and the authenticator all the same
  const word = (body, cookie) => call(ADMIN_URL, '/api/admin/password/', { body, cookie });
  const PASS = 'a long pass phrase', mailed = async (email, n) => {
    for (let i = 0; i < 50 && lettersTo(email).length < n; i++) await new Promise((r) => setTimeout(r, 100));
    assert.equal(lettersTo(email).length, n);
    return lettersTo(email).at(-1).match(/\b\d{6}\b/)[0];
  };
  assert.equal((await word({ email: 'owner@test.ca', password: PASS })).data.error, 'wrong_password', 'none set yet');
  assert.equal((await word({ email: 'owner@test.ca', password: 'short', new: true, language: 'fr' })).data.error, 'short_password');
  const asked = await word({ email: 'Owner@test.ca', password: PASS, new: true, language: 'fr' }), stranger2 = await word({ email: 'nobody@test.ca', password: PASS, new: true, language: 'fr' });
  assert.deepEqual([asked.status, asked.text, asked.cookie], [stranger2.status, stranger2.text, stranger2.cookie], 'the same answer for a stranger');
  const sent = await mailed('owner@test.ca', 1);
  assert.equal(lettersTo('nobody@test.ca').length, 0);
  assert.equal((await word({ email: 'owner@test.ca', password: PASS })).data.error, 'wrong_password', 'not before the code');
  assert.equal((await word({ email: 'owner@test.ca', code: sent === '000000' ? '111111' : '000000' })).data.error, 'wrong_code');
  assert.equal((await owner.act('overview')).status, 200);
  const confirmed = await word({ email: 'owner@test.ca', code: sent });
  assert.match(confirmed.cookie, /as_admin_half=/);
  assert.equal((await word({ email: 'owner@test.ca', code: sent })).data.error, 'wrong_code', 'a code works once');
  assert.equal((await owner.act('overview')).status, 401, 'a new password closes the open sessions');
  const withWord = await word({ email: 'owner@test.ca', password: PASS });
  assert.deepEqual((await call(ADMIN_URL, p, { cookie: withWord.cookie })).data, { step: 'code', email: 'owner@test.ca' });
  assert.equal((await call(ADMIN_URL, '/api/admin/do/', { cookie: withWord.cookie, body: { action: 'overview' } })).status, 401, 'a password alone is not enough');
  const floods = await Promise.all(Array.from({ length: 12 }, () => word({ email: 'owner@test.ca', password: 'not this one' })));
  assert.ok(floods.every((r) => r.data.error === 'wrong_password'));
  assert.equal((await word({ email: 'owner@test.ca', password: PASS })).data.error, 'wrong_password', 'paused, and it does not say so');
  await db.query("update centre.staff_passwords set tried_at = now() - interval '16 minutes'");
  assert.doesNotMatch(JSON.stringify((await db.query('select * from centre.staff_passwords')).rows), /long pass/);
  // on the screens, on the owner's trusted device
  await owner.page.goto(`${ADMIN_URL}/`);
  await owner.page.locator('#email').fill('owner@test.ca');
  await owner.page.locator('#password').fill(PASS);
  await owner.page.locator('.staff-gate .btn').click();
  await owner.inside();

  // guessing: five tries, then a pause, even for the right numbers; tries sent together count too
  const guess = await toGoogle('other@test.ca');
  const { key } = (await call(ADMIN_URL, p, { cookie: guess.cookie })).data;
  const right = appCode(key), bad = right === '000000' ? '111111' : '000000';
  const tries = await Promise.all(Array.from({ length: 12 }, () => call(ADMIN_URL, '/api/admin/code/', { cookie: guess.cookie, body: { code: bad } })));
  assert.equal(tries.filter((r) => r.data.error === 'wrong_code').length, 5);
  assert.equal((await call(ADMIN_URL, '/api/admin/code/', { cookie: guess.cookie, body: { code: right } })).data.error, 'too_many');
  await db.query("update centre.staff_totp set tried_at = now() - interval '16 minutes'");

  const [office, teacher, other] = await Promise.all(['office', 'teacher', 'other'].map(async (n) => (await person(`${n}@test.ca`)).setUp()));
  // a colleague's first visit without Google, on the screens
  await db.query("insert into centre.staff (email, name, role) values ('late@test.ca','Late','teacher')");
  const late = await person('late@test.ca'), at = late.page;
  await at.goto(`${ADMIN_URL}/`);
  await at.locator('.staff-gate .fam-link').click();
  await at.locator('#email').fill('late@test.ca');
  await at.locator('#password').fill('another long phrase');
  await at.locator('.staff-gate .btn').click();
  await at.locator('#numbers').fill(await mailed('late@test.ca', 1));
  await late.type(appCode((await at.locator('.staff-key').textContent()).replaceAll(' ', '')));
  await late.inside();
  await invitation({ ADMIN_URL, db, call, person, owner, office, mailed, lettersTo, idToken, appCode });
  await late.ok('classes.list');

  await t.test('from a registration to a class, attendance, notes and money, seen by the family', async () => {
    const names = await office.ok('staff.names');
    const classId = (await office.ok('classes.save', { title: 'Arabic 8-12', courseId: 'arabic-language-8-12', teacherId: names.find((n) => n.name === 'Teacher').id, room: '2', capacity: 1, priceCents: 1500 })).id;
    const today = soon(-1);
    assert.equal((await office.ok('sessions.add', { classId, from: today, to: soon(20), weekdays: [0, 1, 2, 3, 4, 5, 6], starts: '18:00', ends: '20:00' })).added, 22);
    // one sent from the page /learn-arabic/ before registering took an account: no student, no email
    await db.query("insert into centre.registrations (source, contact_name, contact_phone, course_title, answers) values ('learn-arabic', 'Sam', '+15145550123', 'Arabic', '{}')");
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
    // an older open screen says "here" for everyone nobody touched: the mark already saved stays
    await office.ok('attendance.save', { sessionId: c.sessions[0].id, marks: [{ studentId: placed.studentId, mark: 'present', untouched: true }] });
    assert.equal((await teacher.ok('classes.get', { id: classId })).attendance[0].mark, 'late');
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

    // A brother joins: the price stays the same. Absent or cancelled costs nothing, and a price change never touches the past.
    const owes = async () => (await office.ok('families.get', { id: placed.accountId })).money.balanceCents;
    const brother = (await office.ok('students.save', { accountId: placed.accountId, fullName: 'Adam A' })).id;
    // added without a date of birth: his family completes it, and only then can a course be chosen
    assert.equal((await site('/api/family/register/', { cookie, body: { studentId: brother, courseId: 'arabic-language-8-12' } })).data.error, 'profile_incomplete');
    assert.equal((await site('/api/family/student/', { cookie, body: { id: brother, fullName: 'Adam A', dateOfBirth: '2016-05-05', gender: 'male', isSelf: false } })).status, 200);
    const chess = (await office.ok('classes.save', { title: 'Chess' })).id;
    await office.ok('enrolments.set', { classId: chess, studentId: brother, active: true });
    await office.ok('classes.save', { id: classId, priceCents: 2000 });
    assert.equal(await owes(), 14000);
    await teacher.ok('attendance.save', { sessionId: c.sessions[1].id, marks: [{ studentId: placed.studentId, mark: 'present' }] });
    assert.equal(await owes(), 16000);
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
    const later = slot(soon(16));
    await office.ok('meetings.change', { id: planned.id, to: 'move', date: soon(16), time: later });
    await office.ok('meetings.change', { id: planned.id, to: 'cancel' });
    for (const subject of [/has moved|a changé d’heure/, /is cancelled|est annulée/]) assert.ok(lettersTo('mother@test.ca').some((m) => subject.test(m) && m.includes(later)), `the family hears that it ${subject}: ${lettersTo('mother@test.ca').slice(-2).join(' | ')}`);
    // "Did they come?" and its Undo
    await db.query("insert into centre.appointments (account_id, on_date, at_time, kind, contact_name, contact_phone, students) values ($1, $2, '10:00', 'in-person', 'M', '1', '')", [placed.accountId, soon(-3)]);
    const past = (await db.query('select id from centre.appointments where on_date = $1', [soon(-3)])).rows[0].id;
    for (const status of ['missed', 'booked']) {
      await office.ok('meetings.mark', { id: past, status });
      assert.equal((await db.query('select status from centre.appointments where id = $1', [past])).rows[0].status, status);
    }

    // a class day keeps the price it had, even when its marks come after a price change
    const dear = (await office.ok('classes.save', { title: 'Drawing', priceCents: 1000 })).id;
    await office.ok('sessions.add', { classId: dear, from: soon(-2), to: soon(1), weekdays: [0, 1, 2, 3, 4, 5, 6], starts: '09:00', ends: '10:00' });
    await office.ok('classes.save', { id: dear, priceCents: 9000 });
    assert.deepEqual((await db.query('select price_cents from centre.sessions where class_id = $1 order by on_date', [dear])).rows.map((x) => x.price_cents), [1000, 1000, 9000, 9000]);
    const days = (await office.ok('classes.get', { id: dear })).sessions;
    assert.equal((await office.act('sessions.update', { id: days[3].id, date: days[2].date })).error, 'already_there');
    assert.equal((await office.act('sessions.update', { id: days[3].id, ends: '08:00' })).error, 'invalid');
    // an older screen of a colleague cannot un-place someone who is in a class
    assert.equal((await office.act('registrations.update', { id: lina.id, status: 'declined' })).error, 'closed');
    assert.equal((await office.act('students.save', { accountId: placed.accountId, fullName: 'Not born', dateOfBirth: soon(30) })).error, 'invalid:dateOfBirth');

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
    assert.equal((await call(ADMIN_URL, '/api/admin/paper/?kind=idea&lang=fr')).data.error, 'signed_out');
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

  await t.test('deleting a learner or a family: they are gone, only bare amounts stay', async () => {
    const names = await office.ok('staff.names'), today = soon(0);
    const classId = (await office.ok('classes.save', { title: 'Leavers', courseId: '', teacherId: names.find((n) => n.name === 'Teacher').id, room: '1', capacity: null, priceCents: 1500 })).id;
    await office.ok('sessions.add', { classId, from: today, to: today, weekdays: [0, 1, 2, 3, 4, 5, 6], starts: '00:01', ends: '00:02' });
    const [day] = (await office.ok('classes.get', { id: classId })).sessions;
    const make = async (name, email) => (await office.ok('families.save', { name, email, phone: '514 555 0177', language: 'en' })).id;
    const child = async (accountId, fullName) => (await office.ok('students.save', { accountId, fullName, dateOfBirth: '2017-05-06' })).id;
    const left = async (id) => (await db.query('select email, name, phone, disabled from centre.accounts where id = $1', [id])).rows;
    const before = await office.ok('overview');

    // no money ever counted: no trace, and the meeting to come is cancelled with a word to them
    const gone = await family('gone@test.ca'), goneId = (await office.ok('families.list', { search: 'gone@test.ca' }))[0].id;
    await office.ok('families.save', { id: goneId, name: 'Gone Family', phone: '514 555 0178' });
    const kid = await child(goneId, 'Kid Gone');
    await office.ok('registrations.add', { contactName: 'Gone Family', email: 'gone@test.ca', contactPhone: '514 555 0178', language: 'en', studentName: 'Kid Gone', dateOfBirth: '2017-05-06', gender: 'male', courseId: 'chess', courseTitle: 'Chess' });
    await office.ok('meetings.book', { accountId: goneId, date: soon(18), time: slot(soon(18)), kind: 'in-person' });
    const letters = () => lettersTo('gone@test.ca').length, had = letters();
    assert.equal((await teacher.act('families.delete', { id: goneId })).error, 'not_allowed');
    assert.equal((await teacher.act('students.delete', { id: kid })).error, 'not_allowed');
    await office.ok('families.delete', { id: goneId });
    for (let n = 0; n < 40 && letters() === had; n++) await new Promise((r) => setTimeout(r, 50));
    assert.equal(letters(), had + 1, 'told that the meeting is cancelled');
    for (const table of ['students', 'registrations', 'appointments', 'account_sessions', 'money']) assert.equal((await db.query(`select 1 from centre.${table} where account_id = $1`, [goneId])).rowCount, 0, table);
    assert.deepEqual(await left(goneId), []);
    assert.equal((await site('/api/family/dashboard/', { cookie: gone.cookie })).status, 401, 'signed out at once');
    assert.equal((await office.act('families.delete', { id: goneId })).error, 'not_found', 'a second press');
    const again = await family('gone@test.ca');
    assert.ok(again.cookie, 'the address can start anew');

    // one learner leaves: the class counted stays on the account, without the name
    const stays = await make('Stay Family', 'stay@test.ca'), one = await child(stays, 'First Child'), two = await child(stays, 'Second Child');
    for (const studentId of [one, two]) await office.ok('enrolments.set', { classId, studentId, active: true, since: today });
    await office.ok('attendance.save', { sessionId: day.id, marks: [{ studentId: one, mark: 'present' }, { studentId: two, mark: 'excused' }] });
    await office.ok('notes.add', { classId, studentId: one, body: 'About the first.', shared: true });
    await office.ok('students.delete', { id: one }); await office.ok('students.delete', { id: two });
    const now = await office.ok('families.get', { id: stays });
    assert.deepEqual([now.students, now.notes, now.classes, now.money.balanceCents], [[], [], [], 1500]);
    assert.deepEqual((await db.query('select full_name, date_of_birth, gender from centre.students where account_id = $1', [stays])).rows, [{ full_name: '', date_of_birth: null, gender: null }], 'the one never charged leaves nothing');
    assert.equal((await office.ok('classes.get', { id: classId })).students.length, 0);
    assert.equal((await office.act('students.save', { id: one, fullName: 'Back' })).error, 'not_found');
    assert.equal((await office.act('enrolments.set', { classId, studentId: one, active: true })).error, 'not_found');

    // the family, from the page itself on a phone: asked once more, then the list without them; what was paid still counts
    await office.ok('money.add', { accountId: stays, kind: 'payment', cents: 500, date: today, method: 'cash' });
    const context = await browser.newContext({ storageState: await office.context.storageState(), viewport: { width: 390, height: 844 } }), page = await context.newPage(), shot = (n) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${n}.png` });
    page.setDefaultTimeout(8000);
    const learner = await child(stays, 'Third Child');
    await page.goto(`${ADMIN_URL}/families/${stays}/`);
    await page.locator('.fam-rows').getByText('Third Child').waitFor();
    const french = await page.getByRole('button', { name: 'Modifier', exact: true }).count(), w = french ? ['Modifier', 'Supprimer l’élève', 'Supprimer la famille', 'Garder'] : ['Edit', 'Delete the learner', 'Delete the family', 'Keep'];
    await page.locator('.staff-links').getByRole('button', { name: w[0], exact: true }).click();
    await page.getByRole('button', { name: w[1] }).click(); await page.waitForTimeout(500); await shot('learner');
    await page.locator('.staff-delete').click();
    await page.locator('.fam-rows').getByText('Third Child').waitFor({ state: 'detached' });
    assert.equal((await db.query('select 1 from centre.students where id = $1', [learner])).rowCount, 0);
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: w[0], exact: true }).first().click();
    await page.getByRole('button', { name: w[2] }).scrollIntoViewIfNeeded(); await page.waitForTimeout(500); await shot('edit');
    await page.getByRole('button', { name: w[2] }).click(); await page.waitForTimeout(400); await shot('family');
    await page.getByRole('button', { name: w[3], exact: true }).click(); await page.locator('input[type=email]').waitFor();
    await page.getByRole('button', { name: w[2] }).click(); await page.locator('.staff-delete').click();
    await page.waitForURL('**/families/'); await page.waitForTimeout(700); await shot('after');
    assert.equal(await page.getByText('Stay Family').count(), 0);
    await context.close();
    assert.deepEqual(await left(stays), [{ email: `deleted-${stays}@deleted.invalid`, name: '', phone: '', disabled: true }]);
    assert.equal((await office.act('families.get', { id: stays })).error, 'not_found');
    assert.deepEqual(await office.ok('families.list', { search: 'deleted' }), []);
    const after = await office.ok('overview');
    assert.equal(after.counts.owedCents, before.counts.owedCents, 'they are not asked for money any more');
    assert.equal(after.received.at(-1).cents, before.received.at(-1).cents + 500, 'what came in still counts');
    const direct = new pg.Client({ connectionString: TEST_DB.replace('postgres@', 'avenir_admin@') }); await direct.connect();
    for (const q of ['delete from centre.accounts', 'delete from centre.students', 'delete from centre.money']) await assert.rejects(direct.query(q), /permission denied/);
    await direct.end();
    await office.ok('classes.save', { id: classId, active: false });
  });

  await t.test('the staff pages are refused nothing by the browser rules, and a paper keeps its stricter ones', async () => {
    const context = await browser.newContext({ storageState: await owner.context.storageState() }), seen = [];
    const paths = ['/', '/sign-ups/', '/classes/', '/families/', '/meetings/', '/more/', '/more/team/'];
    await Promise.all(paths.map(async (path) => seen.push(...(await refused(context, ADMIN_URL + path)))));
    assert.deepEqual(seen, []);
    const paper = await context.request.get(`${ADMIN_URL}/api/admin/paper/?kind=registration&lang=en`);
    assert.match(paper.headers()['content-security-policy'], /default-src 'none'/);
    await context.close();
  });

  const team = await owner.ok('staff.list');
  assert.equal((await owner.act('staff.save', { id: team.find((s) => s.role === 'owner').id, active: false })).error, 'yourself');
  await owner.ok('staff.save', { id: team.find((s) => s.name === 'Other').id, active: false });
  assert.equal((await other.act('overview')).status, 401, 'out at once');
  assert.equal((await toGoogle('other@test.ca')).data.error, 'not_staff');
  // a lost phone: everything starts again for that person, and a device trusted before is not any more
  await owner.ok('staff.resetAuthenticator', { id: team.find((s) => s.name === 'Office').id });
  assert.equal((await office.act('overview')).status, 401);
  const old = office.key;
  await office.setUp();
  assert.notEqual(office.key, old);
  const log = JSON.stringify(await owner.ok('audit.list'));
  assert.match(log, /money.add/);
  assert.doesNotMatch(log, /STAFF ONLY|Reads well/, 'the log holds no contents');
});

test('paying by card: what is owed, once, by its own family, and a refund', async () => {
  const sessions = new Map(), asked = [];
  const stripe = http(async (req, res) => {
    let raw = '';
    for await (const c of req) raw += c;
    const send = (code, body) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(body));
    if (req.headers.authorization !== 'Bearer sk_test_pretend') return send(401, {});
    if (req.method === 'POST') {
      const f = Object.fromEntries(new URLSearchParams(raw)), id = `cs_test_${String(asked.length).padStart(12, '0')}`;
      asked.push(f);
      const s = { id, url: `https://checkout.stripe.com/c/${id}`, payment_status: 'unpaid', amount_total: Number(f['line_items[0][price_data][unit_amount]']), currency: 'cad', client_reference_id: f.client_reference_id, payment_intent: null };
      sessions.set(id, s);
      return send(200, s);
    }
    const s = sessions.get(req.url.split('/').at(-1));
    return s ? send(200, s) : send(404, { error: { code: 'resource_missing' } });
  }).listen(3815);
  try {
    const { cookie } = await family('payer@test.ca'), other = await family('other-payer@test.ca');
    const c = new pg.Client({ connectionString: process.env.TEST_DB });
    await c.connect();
    const me = (await c.query("select id from centre.accounts where email = 'payer@test.ca'")).rows[0].id, staff = (await c.query('select id from centre.staff limit 1')).rows[0].id;
    await c.query("update centre.accounts set name = 'A B', phone = '514 555 0100' where id = $1", [me]);
    const pay = (body, who = cookie) => site('/api/family/pay/', { cookie: who, body });
    const balance = async () => (await site('/api/family/dashboard/', { cookie })).data.money.balanceCents;
    assert.equal((await pay({})).data.error, 'nothing_owed');
    assert.equal((await site('/api/family/pay/', { body: {} })).status, 401);
    await c.query("insert into centre.money (account_id, kind, cents, on_date, entered_by) values ($1, 'charge', 12050, current_date, $2)", [me, staff]);
    let r = await pay({ cents: 1 });
    assert.match(r.data.url, /^https:\/\/checkout\.stripe\.com\//);
    assert.equal(asked.at(-1)['line_items[0][price_data][unit_amount]'], '12050', 'the server counts, not the browser');
    for (const [lang, words] of [['en', 'Pay by card'], ['fr', 'Payer par carte'], ['ar', 'الدفع بالبطاقة']]) for (const width of [320, 390, 1280]) {
      const context = await browser.newContext({ viewport: { width, height: 760 }, bypassCSP: true }), page = await context.newPage();
      const [name, value] = cookie.split(/=(.*)/s);
      await context.addCookies([{ name, value: value.split(';')[0], url: process.env.SITE_URL }]);
      await page.addInitScript((l) => localStorage.setItem('as_preferred_lang', l), lang);
      await page.goto(`${process.env.SITE_URL}/family/payments/`);
      await page.getByRole('button', { name: words }).waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${lang} ${width} fits`);
      if (process.env.SHOTS && width === 390) { await page.waitForTimeout(700); await page.screenshot({ path: `${process.env.SHOTS}/pay-${lang}.png` }); }
      await context.close();
    }
    const id = [...sessions.keys()].at(-1), s = sessions.get(id);
    assert.deepEqual((await pay({ session: id })).data, { paid: false }, 'not paid yet');
    assert.equal(await balance(), 12050);
    Object.assign(s, { payment_status: 'paid', payment_intent: 'pi_test_1' });
    assert.equal((await pay({ session: id }, other.cookie)).status, 404, 'another family cannot claim it');
    assert.deepEqual((await pay({ session: id })).data, { paid: true });
    assert.deepEqual((await pay({ session: id })).data, { paid: true });
    const hook = async (event, { secret = 'whsec_pretend', at = Math.floor(Date.now() / 1000) } = {}) => {
      const raw = JSON.stringify(event), v1 = createHmac('sha256', secret).update(`${at}.${raw}`).digest('hex');
      return (await fetch(`${process.env.SITE_URL}/api/stripe/`, { method: 'POST', headers: { 'stripe-signature': `t=${at},v1=${v1}` }, body: raw })).status;
    };
    const done = { type: 'checkout.session.completed', data: { object: { id } } };
    assert.equal(await hook(done), 200);
    assert.equal(await balance(), 0, 'written once, though told four times');
    assert.equal((await site('/api/family/dashboard/', { cookie })).data.money.lines.find((l) => l.kind === 'payment').method, 'card');
    const back = (cents) => ({ type: 'charge.refunded', data: { object: { payment_intent: 'pi_test_1', amount_refunded: cents } } });
    assert.equal(await hook(back(2000), { secret: 'whsec_wrong' }), 400);
    assert.equal(await hook(back(2000), { at: Math.floor(Date.now() / 1000) - 900 }), 400, 'an old message sent again');
    assert.equal(await balance(), 0);
    assert.deepEqual([await hook(back(2000)), await hook(back(2000)), await balance()], [200, 200, 2000]);
    assert.deepEqual([await hook(back(12050)), await balance()], [200, 12050]);
    assert.equal(await hook({ type: 'charge.refunded', data: { object: { payment_intent: 'pi_unknown', amount_refunded: 5 } } }), 200);
    const pub = new pg.Client({ connectionString: process.env.TEST_SITE_DB });
    await pub.connect();
    await assert.rejects(pub.query("insert into centre.money (account_id, kind, cents, on_date, method, stripe_ref) values ($1, 'payment', 5, current_date, 'card', 'x')", [me]), /permission denied/);
    await pub.end();
    await c.end();
  } finally {
    stripe.close();
  }
});

/** Opens a page and gives what the browser refused it under the Content-Security-Policy. */
async function refused(context, url) {
  const page = await context.newPage(), seen = [];
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) seen.push(`${new URL(url).pathname}: ${m.text().slice(0, 200)}`); });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  await page.close();
  return seen;
}

test('browser rules: every public page works under them, and nothing can be sent elsewhere', async () => {
  const { cookie } = await family('rules@test.ca'), context = await browser.newContext(), seen = [];
  const [name, value] = cookie.split(/=(.*)/s);
  await context.addCookies([{ name, value: value.split(';')[0], url: process.env.SITE_URL }]);
  const paths = ['/', '/register/', '/privacy/', '/terms/', '/learn-arabic/', '/family/', '/family/register/', '/family/schedule/', '/family/payments/', '/family/account/', '/family/sign-in/'];
  await Promise.all(paths.map(async (path) => seen.push(...(await refused(context, process.env.SITE_URL + path)))));
  assert.deepEqual(seen, []);
  const page = await context.newPage();
  await page.goto(`${process.env.SITE_URL}/privacy/`);
  assert.equal(await page.evaluate(() => fetch('https://example.com/', { mode: 'no-cors' }).then(() => 'sent', () => 'blocked')), 'blocked');
  assert.match((await context.request.get(`${process.env.SITE_URL}/`)).headers()['content-security-policy'], /object-src 'none'/);
  await context.close();
});

test('odd requests get an answer, not a fault', async () => {
  assert.equal((await site('/api/family/dashboard/', { cookie: 'as_family=%E0%A4%A' })).status, 401);
  for (const q of ['month=2026-99', 'date=2026-02-31', 'date=2026-13-01']) assert.equal((await site(`/api/appointments/?${q}`)).status, 400, q);
});

test('two tabs cannot book two meetings, and an Arabic family is answered in Arabic', async () => {
  const { cookie } = await family('twice@test.ca');
  await site('/api/family/profile/', { cookie, body: { name: 'Twice', phone: '514 555 0333', language: 'ar' } });
  const made = await Promise.all([20, 21, 22, 23].map((n) => site('/api/family/appointment/', { cookie, body: { action: 'book', date: soon(n), time: slot(soon(n)), kind: 'in-person' } })));
  assert.deepEqual(made.map((m) => m.status).sort(), [200, 409, 409, 409]);
  const child = await site('/api/family/student/', { cookie, body: { fullName: 'Nour', dateOfBirth: '2016-01-01', gender: 'female', isSelf: false } });
  assert.equal((await site('/api/family/register/', { cookie, body: { studentId: child.data.id, courseId: 'arabic-language-8-12' } })).status, 200);
  assert.ok(lettersTo('twice@test.ca').some((m) => /وصلنا تسجيل/.test(m)), lettersTo('twice@test.ca').join('\n---\n').slice(0, 900));
});

test('the public login of the database cannot read staff matters', async () => {
  const c = new pg.Client({ connectionString: process.env.TEST_SITE_DB });
  await c.connect();
  for (const q of ['centre.staff', 'centre.staff_invites', 'centre.staff_totp', 'centre.staff_passwords', 'centre.staff_sessions', 'centre.audit_log', 'centre.notes']) await assert.rejects(c.query(`select * from ${q}`), /permission denied/, q);
  await assert.rejects(c.query('select staff_note from centre.registrations'), /permission denied/);
  await assert.rejects(c.query('delete from centre.money'), /permission denied/);
  await c.end();
});
