import assert from 'node:assert/strict';

/** An invitation link: made by the person in charge, used by two new colleagues (Google, then a password), and what it must refuse. */
export async function invitation({ ADMIN_URL, db, call, person, owner, office, mailed, lettersTo, idToken, appCode }) {
  assert.equal((await office.act('staff.invite', { role: 'office' })).status, 403, 'the person in charge alone makes a link');
  assert.equal((await owner.act('staff.invite', { role: 'owner' })).status, 400, 'no link makes a person in charge');
  await owner.page.goto(`${ADMIN_URL}/more/team/`);
  await owner.page.locator('.staff-title button').first().click();
  await owner.page.locator('.fam-panel-end .btn-ink:visible').click();
  const link = await owner.page.locator('.staff-field input[readonly]').inputValue(), secret = link.split('#join=')[1];
  assert.ok(link.startsWith(`${ADMIN_URL}/#join=`) && secret.length > 40);
  const kept = [(await db.query('select * from centre.staff_invites')).rows, (await db.query('select * from centre.audit_log')).rows];
  assert.ok(!JSON.stringify(kept).includes(secret), 'the secret is kept nowhere');

  const opens = async (who, name) => {
    await who.page.goto(link);
    await who.page.locator('#name').fill(name);
    await who.page.locator('.staff-gate .btn').click();
    await who.page.locator('.staff-google').waitFor();
    assert.doesNotMatch(who.page.url(), /join/, 'the secret leaves the address bar');
  };
  const app = async (who) => { await who.type(appCode((await who.page.locator('.staff-key').textContent()).replaceAll(' ', ''))); await who.inside(); };
  const staffRow = async (email) => (await db.query('select name, role, active, pending from centre.staff where email = $1', [email])).rows[0];

  const lina = await person('lina@test.ca');
  await opens(lina, 'Lina');
  await lina.page.locator('.staff-google').click();
  await app(lina);
  assert.deepEqual(await staffRow('lina@test.ca'), { name: 'Lina', role: 'teacher', active: true, pending: false });
  assert.equal((await lina.act('staff.list')).status, 403);

  const omar = await person('omar@test.ca');
  await opens(omar, 'Omar');
  await omar.page.locator('#email').fill('omar@test.ca');
  await omar.page.locator('#password').fill('a third long phrase');
  await omar.page.locator('.staff-gate .btn').click();
  const numbers = await mailed('omar@test.ca', 1);
  assert.deepEqual(await staffRow('omar@test.ca'), { name: 'Omar', role: 'teacher', active: false, pending: true }, 'not staff before the code');
  assert.ok(!(await owner.ok('staff.list')).some((s) => s.email === 'omar@test.ca'));
  await omar.page.locator('#numbers').fill(numbers);
  await app(omar);
  assert.ok(lettersTo('centre@test.ca').some((m) => m.includes('Omar (omar@test.ca)')), 'the centre is told');

  /** Opens a link and comes back from Google, all by hand. */
  const joinWith = async (token, email) => {
    const j = await call(ADMIN_URL, '/api/admin/join/', { body: { token, name: 'X' } });
    if (!j.cookie) return j.data.error;
    const go = await fetch(`${ADMIN_URL}/api/admin/google/`, { redirect: 'manual' }), q = new URL(go.headers.get('location')).searchParams;
    const cookie = `${go.headers.getSetCookie()[0].split(';')[0]}; ${j.cookie}`;
    return (await call(ADMIN_URL, '/api/admin/google/callback/', { cookie, body: { token: await idToken(email, q.get('nonce')), state: q.get('state') } })).data;
  };
  assert.equal(await joinWith('made-up', 'eve@test.ca'), 'link_ended');
  await db.query(`update centre.staff set active = false where email = 'lina@test.ca'`);
  assert.deepEqual(await joinWith(secret, 'lina@test.ca'), { error: 'not_staff' }, 'someone taken off the list stays off');
  assert.deepEqual(await joinWith(secret, 'office@test.ca'), { ok: true });
  assert.equal((await staffRow('office@test.ca')).role, 'office', 'a link never changes a colleague');
  await db.query('update centre.staff_invites set uses = 49');
  const crowd = await Promise.all(Array.from({ length: 6 }, (_, n) => joinWith(secret, `crowd${n}@test.ca`)));
  assert.equal(crowd.filter((r) => r.ok).length, 1, 'the limit holds for people joining together');
  await db.query(`update centre.staff_invites set uses = 0, created_at = now() - interval '8 days'`);
  assert.equal(await joinWith(secret, 'eve@test.ca'), 'link_ended', 'after 7 days');
  await db.query('update centre.staff_invites set created_at = now()');
  const { token: newer } = await owner.ok('staff.invite', { role: 'teacher' });
  assert.equal(await joinWith(secret, 'eve@test.ca'), 'link_ended', 'a new link ends the one before');
  await owner.ok('staff.inviteEnd', { role: 'teacher' });
  assert.equal(await joinWith(newer, 'eve@test.ca'), 'link_ended', 'turned off');
  await db.query(`update centre.staff set active = false where email like 'crowd%'`);
}
