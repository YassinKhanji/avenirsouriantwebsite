-- The centre's records: families, students, registrations, meetings, classes, attendance, notes, announcements, payments,
-- staff and the audit log. Everything lives in the schema "centre"; the old tables in "public" are not touched.
-- Two logins use it: avenir_site (the public website) and avenir_admin (the private admin site). See 002_roles.sql.
begin;
create schema if not exists centre;

create table if not exists centre.staff (
  id          bigint generated always as identity primary key,
  email       text not null unique check (email = lower(email)),
  name        text not null,
  role        text not null check (role in ('owner', 'office', 'teacher')),
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);
alter table centre.staff add column if not exists last_sign_in_at timestamptz;
alter table centre.staff add column if not exists pending boolean not null default false; -- invited, address not proved yet: not staff
-- Invitation links: only the hash of the secret in the link. One works at a time for each role.
create table if not exists centre.staff_invites (
  token_hash text primary key,
  role       text not null check (role in ('office', 'teacher')),
  made_by    bigint not null references centre.staff(id),
  created_at timestamptz not null default now(),
  ended_at   timestamptz,
  uses       int not null default 0
);
-- The authenticator app of each person: its key sealed by the staff site, the last half-minute used, and wrong tries.
create table if not exists centre.staff_totp (
  staff_id     bigint primary key references centre.staff(id) on delete cascade,
  secret       text not null,
  confirmed_at timestamptz,
  last_step    bigint not null default 0,
  tries        int not null default 0,
  tried_at     timestamptz,
  created_at   timestamptz not null default now()
);
-- A password for whoever prefers it to Google (scrypt), and the next one, aside until its emailed code comes back.
create table if not exists centre.staff_passwords (
  staff_id   bigint primary key references centre.staff(id) on delete cascade,
  hash       text,
  tries      int not null default 0,
  tried_at   timestamptz,
  next_hash  text,
  code_hash  text,
  code_at    timestamptz,
  code_tries int not null default 0,
  sent       int not null default 0,
  sent_from  timestamptz
);
create table if not exists centre.staff_sessions (
  token_hash text primary key,
  staff_id   bigint not null references centre.staff(id) on delete cascade,
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now()
);

create table if not exists centre.accounts (
  id              uuid primary key default gen_random_uuid(),
  email           text not null unique check (email = lower(email)),
  name            text not null default '',
  phone           text not null default '',
  language        text not null default 'fr' check (language in ('en', 'fr', 'ar')),
  google_sub      text unique,
  disabled        boolean not null default false,
  created_at      timestamptz not null default now(),
  last_sign_in_at timestamptz
);
create table if not exists centre.account_sessions (
  token_hash text primary key,
  account_id uuid not null references centre.accounts(id) on delete cascade,
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now()
);
create table if not exists centre.email_codes (
  id         bigint generated always as identity primary key,
  email      text not null,
  ip_hash    text not null,
  code_hash  text not null,
  attempts   int not null default 0,
  used       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists email_codes_email on centre.email_codes (email, created_at desc);
create index if not exists email_codes_ip on centre.email_codes (ip_hash, created_at desc);

create table if not exists centre.students (
  id            uuid primary key default gen_random_uuid(),
  account_id    uuid not null references centre.accounts(id),
  full_name     text not null,
  date_of_birth date,
  gender        text check (gender in ('female', 'male')), -- some courses are for girls or for boys only
  is_self       boolean not null default false,            -- the account holder, 18 or older, learns too
  created_at    timestamptz not null default now()
);
create index if not exists students_account on centre.students (account_id);

create table if not exists centre.registrations (
  id            uuid primary key default gen_random_uuid(),
  source        text not null check (source in ('website', 'learn-arabic', 'staff')),
  submission_id text unique,
  account_id    uuid references centre.accounts(id),
  student_id    uuid references centre.students(id),
  contact_name  text not null,
  contact_email text not null default '',
  contact_phone text not null default '',
  language      text not null default 'fr',
  course_id     text not null default '',
  course_title  text not null,
  answers       jsonb not null default '{}',
  status        text not null default 'new' check (status in ('new', 'contacted', 'waitlist', 'placed', 'declined', 'withdrawn')),
  staff_note    text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists registrations_status on centre.registrations (status, created_at desc);
create index if not exists registrations_account on centre.registrations (account_id);

create table if not exists centre.appointments (
  id                uuid primary key default gen_random_uuid(),
  account_id        uuid not null references centre.accounts(id),
  on_date           date not null,
  at_time           time not null,
  kind              text not null check (kind in ('virtual', 'in-person')),
  virtual_option    text check (virtual_option in ('meet', 'phone')),
  meeting_link      text,
  calendar_event_id text,
  contact_name      text not null,
  contact_phone     text not null default '',
  students          text not null default '',
  status            text not null default 'booked' check (status in ('booked', 'cancelled', 'done', 'missed')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists appointments_slot on centre.appointments (on_date, at_time) where status = 'booked';
create index if not exists appointments_account on centre.appointments (account_id);

create table if not exists centre.classes (
  id         uuid primary key default gen_random_uuid(),
  course_id  text not null default '',
  title      text not null,
  teacher_id bigint references centre.staff(id),
  room       text not null default '',
  capacity   int check (capacity > 0),
  price_cents int check (price_cents > 0), -- per class attended; null: nothing is counted by itself
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists centre.sessions (
  id        uuid primary key default gen_random_uuid(),
  class_id  uuid not null references centre.classes(id) on delete cascade,
  on_date   date not null,
  starts    time not null,
  ends      time not null check (ends > starts),
  room      text not null default '',
  cancelled boolean not null default false,
  note      text not null default '',
  told      boolean not null default false, -- families were emailed that it is cancelled
  unique (class_id, on_date, starts)
);
create index if not exists sessions_date on centre.sessions (on_date);
alter table centre.sessions add column if not exists price_cents int; -- the class's price on that day: a later price never changes it
create table if not exists centre.enrolments (
  class_id   uuid not null references centre.classes(id) on delete cascade,
  student_id uuid not null references centre.students(id),
  active     boolean not null default true,
  since      date not null default (now() at time zone 'America/Toronto')::date, -- class days before it are not theirs to attend or pay
  told       boolean not null default false, -- the family was emailed that the place is confirmed
  created_at timestamptz not null default now(),
  primary key (class_id, student_id)
);
create index if not exists enrolments_student on centre.enrolments (student_id);
create table if not exists centre.attendance (
  session_id uuid not null references centre.sessions(id) on delete cascade,
  student_id uuid not null references centre.students(id),
  mark       text not null check (mark in ('present', 'late', 'absent', 'excused')),
  cents      int not null default 0, -- owed for this class, fixed when it is marked: a later price never changes it
  marked_by  bigint not null references centre.staff(id),
  marked_at  timestamptz not null default now(),
  primary key (session_id, student_id)
);
create table if not exists centre.notes (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references centre.students(id),
  class_id   uuid references centre.classes(id),
  body       text not null,
  shared     boolean not null default true, -- false: staff only, never sent to the family
  written_by bigint not null references centre.staff(id),
  created_at timestamptz not null default now()
);
create index if not exists notes_student on centre.notes (student_id, created_at desc);
create table if not exists centre.announcements (
  id         uuid primary key default gen_random_uuid(),
  class_id   uuid references centre.classes(id), -- null: every family
  texts      jsonb not null, -- { "fr": { "title", "body" }, ... } in one or more of en, fr, ar
  archived   boolean not null default false,
  written_by bigint not null references centre.staff(id),
  created_at timestamptz not null default now()
);

-- Money, in cents. Classes attended are owed through centre.attendance; here are the payments received and any other charge
-- (a book, a deposit). A mistake is voided, never deleted.
create table if not exists centre.money (
  id          uuid primary key default gen_random_uuid(),
  account_id  uuid not null references centre.accounts(id),
  student_id  uuid references centre.students(id),
  kind        text not null check (kind in ('charge', 'payment')),
  cents       int not null check (cents > 0),
  on_date     date not null, -- charge: due date; payment: day received
  method      text check (method in ('cash', 'e-transfer', 'other')),
  description text not null default '',
  voided      boolean not null default false,
  entered_by  bigint not null references centre.staff(id),
  created_at  timestamptz not null default now(),
  check ((kind = 'payment') = (method is not null))
);
create index if not exists money_account on centre.money (account_id, on_date);

-- Paid online by card through Stripe (owner 2026-12-27). Nobody at the centre enters these: the two functions below write them, once each, and
-- the public website may do nothing else with money.
alter table centre.money add column if not exists stripe_ref text unique;
alter table centre.money alter column entered_by drop not null;
alter table centre.money drop constraint if exists money_method_check;
alter table centre.money add constraint money_method_check check (method in ('cash', 'e-transfer', 'other', 'card'));
alter table centre.money drop constraint if exists money_someone;
alter table centre.money add constraint money_someone check (entered_by is not null or stripe_ref is not null);

create or replace function centre.card_paid(family uuid, paid_cents int, ref text) returns boolean
language plpgsql security definer set search_path = pg_catalog as $$
begin
  insert into centre.money (account_id, kind, cents, on_date, method, stripe_ref)
  values (family, 'payment', paid_cents, (now() at time zone 'America/Toronto')::date, 'card', ref) on conflict (stripe_ref) do nothing;
  return found;
end $$;
-- `total_cents`: everything given back so far on that payment. Only what is new is written, as a line the family owes again.
create or replace function centre.card_refunded(ref text, total_cents int) returns boolean
language plpgsql security definer set search_path = pg_catalog as $$
declare p record; before int;
begin
  select id, account_id, cents into p from centre.money where stripe_ref = ref for update;
  if not found then return false; end if;
  select coalesce(sum(cents), 0) into before from centre.money where starts_with(stripe_ref, ref || ':back:');
  if least(total_cents, p.cents) <= before then return false; end if;
  insert into centre.money (account_id, kind, cents, on_date, description, stripe_ref)
  values (p.account_id, 'charge', least(total_cents, p.cents) - before, (now() at time zone 'America/Toronto')::date, 'refund', ref || ':back:' || total_cents);
  return true;
end $$;
revoke all on function centre.card_paid(uuid, int, text), centre.card_refunded(text, int) from public;

create table if not exists centre.audit_log (
  id       bigint generated always as identity primary key,
  at       timestamptz not null default now(),
  staff_id bigint references centre.staff(id),
  action   text not null,
  detail   jsonb not null default '{}' -- ids and the names of the changed fields, never their contents
);

-- Deleting a learner or a family (owner 2026-12-29). Everything about them goes. Only when money was counted do the bare amounts stay, for the
-- centre's books, on a row without a name, a birth date, an email or a phone. The staff login may delete nothing by itself: only these two.
alter table centre.accounts add column if not exists deleted_at timestamptz;
alter table centre.students add column if not exists deleted_at timestamptz;
create or replace function centre.delete_student(who uuid) returns boolean
language plpgsql security definer set search_path = pg_catalog as $$
begin
  perform 1 from centre.students where id = who and deleted_at is null for update;
  if not found then return false; end if;
  delete from centre.notes where student_id = who;
  delete from centre.registrations where student_id = who;
  delete from centre.enrolments where student_id = who;
  delete from centre.attendance where student_id = who and cents = 0;
  if exists (select 1 from centre.attendance where student_id = who) or exists (select 1 from centre.money where student_id = who) then
    update centre.students set full_name = '', date_of_birth = null, gender = null, is_self = false, deleted_at = now() where id = who;
  else
    delete from centre.students where id = who;
  end if;
  return true;
end $$;
create or replace function centre.delete_family(family uuid) returns boolean
language plpgsql security definer set search_path = pg_catalog as $$
declare address text; s record;
begin
  select email into address from centre.accounts where id = family and deleted_at is null for update;
  if not found then return false; end if;
  delete from centre.account_sessions where account_id = family;
  delete from centre.email_codes where email = address;
  delete from centre.appointments where account_id = family;
  for s in select id from centre.students where account_id = family and deleted_at is null loop perform centre.delete_student(s.id); end loop;
  delete from centre.registrations where account_id = family or (account_id is null and lower(contact_email) = address);
  if exists (select 1 from centre.students where account_id = family) or exists (select 1 from centre.money where account_id = family) then
    update centre.accounts set email = 'deleted-' || id || '@deleted.invalid', name = '', phone = '', google_sub = null, disabled = true, last_sign_in_at = null, deleted_at = now() where id = family;
  else
    delete from centre.accounts where id = family;
  end if;
  return true;
end $$;
revoke all on function centre.delete_student(uuid), centre.delete_family(uuid) from public;

-- What the public website may know about a class: the teacher's name, not the staff table.
create or replace view centre.class_info as
  select c.id, c.course_id, c.title, c.room, c.active, s.name as teacher
  from centre.classes c left join centre.staff s on s.id = c.teacher_id;

-- Every line of a family's account: classes attended (never a cancelled one), other charges, payments.
create or replace view centre.money_lines as
  select id::text as id, account_id, student_id, null::uuid as class_id, kind, cents, on_date, method, description from centre.money where not voided
  union all
  select a.session_id || ':' || a.student_id, s.account_id, a.student_id, x.class_id, 'class', a.cents, x.on_date, null, ''
  from centre.attendance a join centre.sessions x on x.id = a.session_id join centre.students s on s.id = a.student_id
  where a.cents > 0 and not x.cancelled;
commit;
