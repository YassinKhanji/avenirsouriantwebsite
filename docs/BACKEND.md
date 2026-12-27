# The backend: families, staff and the private admin site

One codebase, two sites, one Neon database (project "avenirsouriant website", schema `centre`).

| | Public site | Admin site |
|---|---|---|
| Vercel project | the existing one | its own project, `SITE=admin`, its own address |
| Who gets in | everyone; families sign in | only staff, in two steps |
| Files it builds | everything except `*.admin.ts(x)` | only `*.admin.ts(x)` |
| Database login | `avenir_site`: cannot read staff, authenticators, the log, staff-only notes | `avenir_admin` |

**Why two sites.** The public site contains no admin page, route or link, so there is nothing on it to find or attack. A fault there cannot
open the admin, because its database login has no right to staff matters.

**The admin's two steps, checked on every request.** 1) Google, or an address on the staff list and its password, says who it is. A password is set or
replaced only with six digits emailed to that address (`POST /api/admin/password/`, `password.ts`, scrypt; five wrong ones pause it 15 minutes). Google (`/api/admin/google/`; the answer comes back behind the `#`, so it needs
the client ID and the return address `ADMIN_ORIGIN/api/admin/google/callback/` at Google, and no secret). 2) Six digits of an authenticator app (`POST /api/admin/code/`),
asked once every 30 days on a device; five wrong ones pause that person for 15 minutes, a used one never works again, and the key is shown only until the first right code.
A session lasts at most 12 hours, 30 minutes idle (`src/server/admin/auth.ts`, `totp.ts`). Then the role, checked by the server field by field: `owner` everything; `office`
everything except staff and the log; `teacher` only their own classes: names, attendance, notes, cancelling a class with a reason. A teacher never
receives phone numbers, addresses, birth dates, prices or payments.

## Rules for pages
- Addresses end with `/`. Writes are `POST` with a JSON body, from a page of the same site. Errors are `{ "error": "<code>" }`: the page puts the code into words.
- Papers: `GET /api/admin/paper/?kind=...&lang=en|fr|ar`, a black and white page to print or save as a PDF. `registration` (blank, or filled in with `&id=` of a
  registration), `idea` (a course proposal for someone who is not staff), `attendance` (`&id=` of a class; teachers too, their own classes), `list` (all registrations, a file
  for Excel). Each one with families' information leaves an audit line. The blank ones are also real PDFs: `/forms/avenir-registration-fr.pdf`, `/forms/avenir-idea-ar.pdf`...
  After a change of courses or words write them again: `FORMS_DIR=$PWD/public/forms test/run.sh`.
- `registrations.add` types in a paper registration: `email, contactName, contactPhone, language, self?, studentName, dateOfBirth, gender, relationship?, education?, payment?,
  courseId?, courseTitle` (relationship and payment as on the website: `Mother`, `Father`, `Legal Guardian`; `Cash`, `e-Transfer`; anything else is "other").
- Any route: `401 signed_out`, `400 invalid` or `invalid:<field>`, `404 not_found`, `500 unavailable`.
- Dates `"2026-10-04"`, times `"18:15"`, both Toronto time and already text: do not turn them into a JavaScript `Date` to show them. `createdAt` is an ISO moment. Money is in cents.
- Admin pages are `page.admin.tsx`, `layout.admin.tsx`. Shared components keep normal names. Never import `src/server/admin/*` (except `import type`) from a public file.

- A write answers `{ id }` or `{ ok: true }`: read the dashboard (or the action's `.get`) again to show the new state.
- Undo: `attendance.save`, `sessions.update` (`cancelled`), `money.void` (`voided`), `registrations.update`, `announcements.archive`, a moved meeting: send the old value again. A cancelled meeting: book the same slot again. A meeting change sends emails at once, so hold it on screen for the 6 seconds and send it after (and when the page is left, with `fetch(..., { keepalive: true })`).

## Money
Owed = classes attended (present or late) at the class's price of that day, less 10% when another member of the family is in a class too, plus other
charges, less payments. Absent, excused and cancelled cost nothing. Computed on the server only: show `money.balanceCents` (above 0: owed; below 0: paid in
advance) and `money.lines` (`class`, `charge`, `payment`). A class without a price counts nothing by itself.

## Family site (`src/app/api/family/*`)
Account first, then learners, then courses.
Registering takes an account (owner, 2026-12-26: "the families dashboard is the only way to register into courses"). Every Register button goes to
`/family/register/`; someone signed out signs in first and then lands there. `/register-now/` redirects to it. The staff can still type in a paper form.
Both sites read one database, so a change shows on the other side at its next read: families every minute and on coming back to the page, the staff on
opening a page and on coming back to it. No timer on the staff side: it would keep an unattended session open. Sign-ups and meetings show the family's name
and phone of today, not those of the day they registered.

| Route | Body | Answer, special errors |
|---|---|---|
| `POST code/` | `email`, `language` (en, fr, ar) | emails six digits, 10 minutes. Same answer for a known or new address. `too_many` |
| `POST verify/` | `email`, `code`, `language` | signs in, makes the account on the first visit. `wrong_code`, `code_over` (used, too old or tried five times: only a new code helps), `disabled` |
| link to `google/` | | to Google and back to `/family/`, or `/family/sign-in/?google=off` (not set up) or `?google=failed` |
| `POST sign-out/` | | |
| `GET dashboard/` | | `account` and everything in `FamilyView` (`src/server/familyView.ts`) |
| `POST profile/` | `name`, `phone`, `language` | name and phone are needed before a registration or a meeting |
| `POST student/` | `id?`, `fullName`, `dateOfBirth`, `gender` (female, male), `isSelf` | `{ id }`. `needs_parent` (isSelf under 18), `already_added`, `too_many` (15), `ask_centre` (already in a class) |
| `POST register/` | `studentId`, `courseId` (`src/lib/coursesConfig.ts`) | `{ id }`, two emails. `profile_incomplete`, `not_eligible` (age or gender), `already_registered` |
| `POST withdraw/` | `id` | `closed` (already placed or closed) |
| `POST appointment/` | `action: "book"`, `date`, `time`, `kind` (virtual, in-person), `virtualOption` (meet, phone) | `{ id, meetingLink }`. `profile_incomplete`, `meeting_exists`, `slot_full`, `slot_passed`, `no_such_slot` |
| `POST appointment/` | `action: "move"`, `id`, `date`, `time`, or `action: "cancel"`, `id` | `closed` (past or cancelled), `slot_*` |
| `GET /api/appointments/?date=` or `?month=` | | free slots |

Show only the courses that fit: `checkCourseEligibility(course, { age: calculateAge(dateOfBirth), gender, pathway: isSelf ? 'adult' : 'parent' })`; the server checks again.
First visit: `account.name` or `account.phone` is empty, or `students` is empty.

## Admin site (`src/app/api/admin/*`)
`GET session/` → `{ step }`: `google` (show the button to `/api/admin/google/`; `/?google=failed|not_staff` says why someone is back), `setup` (`key`, `link` for the QR code), `code`, or `in` (`name`, `email`, `role`).
`POST code/ { code }` → `wrong_code`, `too_many`, `signed_out`. `src/lib/adminClient.ts` does the other calls: `admin('registrations.list', { status: 'new' })` (typed), `post('/api/admin/sign-out/')`.

Every read and write is one action of `POST do/` `{ action, input }` → `{ data }`. `not_allowed` when the role may not. Types: `src/server/admin/actions.ts`.

| Action | Input | Who |
|---|---|---|
| `overview` | | all (a teacher: own classes, no counts or meetings) |
| `registrations.list` | `status?` | office |
| `registrations.update` | `id`, `status?`, `staffNote?` | office |
| `registrations.place` | `id`, `classId`, `since?` (first class day, today by default), and for a request without a student `studentName`, `dateOfBirth?`, `email` if none was left | office. `class_full` |
| `meetings.list` / `.mark` / `.change` / `.book` | `from`, `to` / `id`, `status` (done, missed) / `id`, `to` (move, cancel), `date?`, `time?` / `accountId`, `date`, `time`, `kind`, `virtualOption?` | office. Errors as for families |
| `families.list` / `.get` / `.save` | `search?` / `id` / `id?`, `email`, `name`, `phone`, `language`, `disabled?` | office. `email_taken` |
| `students.save` | `id?`, `accountId`, `fullName`, `dateOfBirth?`, `gender?` | office |
| `classes.list` / `.get` | / `id` | all |
| `classes.save` | `id?`, `title`, `courseId`, `teacherId`, `room`, `capacity`, `priceCents`, `active` | office |
| `sessions.add` | `classId`, `from`, `to`, `weekdays` (0 Sunday to 6), `starts`, `ends`, `room?` | office |
| `sessions.update` | `id`, `date?`, `starts?`, `ends?`, `room?`, `cancelled?`, `note?` (the reason: families see it) | office; a teacher only `cancelled` and `note` |
| `enrolments.set` | `classId`, `studentId`, `active`, `since?` (a date, when they already came before being entered here) | office. `class_full` |
| `attendance.save` | `sessionId`, `marks: [{ studentId, mark, untouched? }]` (present, late, absent, excused; `untouched` never replaces a mark already saved) | all. `closed` (to come, or cancelled). `not_found`: a day before the learner's `since` (in `classes.get` students) that has no mark yet |
| `notes.add` / `.share` | `classId`, `studentId`, `body`, `shared` / `id`, `shared` | all; `shared: false` is never sent to the family |
| `announcements.list` | | all |
| `announcements.add` / `.archive` | `classId?` (none: every family), `texts: { fr: { title, body }, en?, ar? }` / `id`, `archived` | office |
| `money.add` / `.void` | `accountId`, `studentId?`, `kind` (charge, payment), `cents`, `date`, `method` (payment: cash, e-transfer, other), `description?` / `id`, `voided` | office |
| `staff.names` | | office |
| `staff.list` / `.save` / `.resetAuthenticator` | / `id?`, `email`, `name`, `role`, `active` / `id` | owner. `yourself`, `email_taken` |
| `audit.list` | `before?` | owner |

**Emails to families**, in their language, 10 seconds after the change, so what is undone on screen in time is never sent: a learner put in a class (`registrations.place`, `enrolments.set`), a class day to come cancelled (with its `note`), and the same day put back after that email. Past days send nothing. To undo a removal from a class, send `active: true` with the learner's old `since`.

Every write leaves a line in the log: who, when, which action, which record, which fields. Never the contents.

**By card** (owner 2026-12-27, `src/server/pay.ts`). `POST /api/family/pay/` with `{}` answers `{ url }`: Stripe's page for the whole balance, counted by the server. Back
on `/family/payments/?paid=<session>` the page sends `{ session }` and gets `{ paid }`. Stripe also tells `/api/stripe/`, for whoever closed the page. Either way the payment is written
once (`centre.card_paid`, unique `stripe_ref`, method `card`), which is all the public login may do with money. A refund is made at Stripe and comes back by
itself as a charge named `refund` (`centre.card_refunded`). Codes: `409 nothing_owed`, `404 not_found` (closed, or another family's payment).

## Settings (names only; values live in Vercel)
- Both: `DATABASE_URL` (each its own login), `SMTP_*`, `CONTACT_EMAIL`, the calendar's `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_CALENDAR_ID`.
- Public: `SITE_ORIGIN` (`https://www.avenirsouriant.com`), `GOOGLE_SIGNIN_CLIENT_ID`, `GOOGLE_SIGNIN_CLIENT_SECRET`. Return address at Google: `<SITE_ORIGIN>/api/family/google/callback/`.
- Public, to open card payments: `STRIPE_SECRET_KEY` (the centre's own Stripe account), `STRIPE_WEBHOOK_SECRET`. At Stripe, a webhook to `<SITE_ORIGIN>/api/stripe/` (with
  the last `/`) for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`. Without the key no button shows.
- Admin: `SITE=admin`, `ADMIN_ORIGIN`, `STAFF_GATE_SECRET` (32 random characters or more; a change makes everyone set up the app again), `GOOGLE_SIGNIN_CLIENT_ID`, the same `SMTP_*` as the public site. `ADMIN_DEV_EMAIL` works in `next dev` only.

Browser rules (`next.config.ts`): pages load and send only to our own address, plus the map's frame. A new outside service called from a page must be
added there. The printed forms write their own, stricter rules.

Without `DATABASE_URL` the public forms still send their emails, as before.

## Setting it up
1. Create the two logins, then run `db/001_centre.sql` and `db/002_roles.sql` (safe to run again). Add the owner: `insert into centre.staff (email, name, role) values (...)`; everyone else is added on the admin site.
2. The staff site is the branch `claude/awesome-bell-ezotaf` of the same Vercel project (`SITE=admin` on that branch), with its own address. A change merged to
   `main` reaches it once that branch has it too. `ADMIN_ORIGIN` holds its addresses, with commas; each needs its return address at Google.
3. Colleagues join with an invitation link from the Team page (`src/server/admin/join.ts`): the person in charge picks the role (administration or teacher) and
   sends the link. Whoever opens it says their name, proves an address (Google, or the emailed code), then sets up the authenticator app. The link works for 7
   days and 50 people; a new one for the same role, or 'Turn off', ends it. It never changes a colleague's role and never lets back in someone taken off the list.
4. Test: `test/run.sh` (a throwaway Postgres, both sites built, a pretend mailbox).

## Made-up sample: `GET /api/family/dashboard/`
```json
{
  "account": { "id": "6636e453-9ba6-4d4d-96fc-13be784bb248", "email": "parent@example.com", "name": "Parent Example", "phone": "514 555 0100", "language": "fr" },
  "students": [{ "id": "d9cbcf81-bc8a-4df2-8b36-e8902323931e", "fullName": "Lina Example", "dateOfBirth": "2016-01-02", "gender": "female", "isSelf": false }],
  "registrations": [{ "id": "1269bdab-075d-4ab8-b548-e1043dae3014", "studentId": "d9cbcf81-bc8a-4df2-8b36-e8902323931e", "courseId": "arabic-language-8-12", "courseTitle": "Arabic Language Course for Children – Ages 8–12", "status": "placed", "canWithdraw": false, "createdAt": "2026-12-25T19:57:07.830Z" }],
  "appointments": [{ "id": "7a1d2c3e-0000-4000-8000-000000000001", "date": "2027-01-05", "time": "18:15", "kind": "virtual", "virtualOption": "meet", "meetingLink": "https://meet.google.com/xxx-xxxx-xxx", "students": "Lina Example", "status": "booked", "canChange": true }],
  "classes": [{ "classId": "7347f2b4-6b29-48dc-a3d7-4b6430880fce", "studentId": "d9cbcf81-bc8a-4df2-8b36-e8902323931e", "title": "Arabic 8-12", "courseId": "arabic-language-8-12", "teacher": "Teacher Example", "room": "2" }],
  "sessions": [{ "id": "7a1d2c3e-0000-4000-8000-000000000002", "classId": "7347f2b4-6b29-48dc-a3d7-4b6430880fce", "date": "2027-01-08", "starts": "18:00", "ends": "20:00", "room": "2", "cancelled": true, "note": "Snow storm" }],
  "announcements": [{ "id": "7a1d2c3e-0000-4000-8000-000000000003", "classId": null, "texts": { "fr": { "title": "Bonne rentrée", "body": "..." } }, "createdAt": "2027-01-02T15:00:00.000Z" }],
  "attendance": [{ "studentId": "d9cbcf81-bc8a-4df2-8b36-e8902323931e", "classId": "7347f2b4-6b29-48dc-a3d7-4b6430880fce", "date": "2027-01-04", "mark": "present" }],
  "notes": [{ "id": "7a1d2c3e-0000-4000-8000-000000000004", "studentId": "d9cbcf81-bc8a-4df2-8b36-e8902323931e", "classId": "7347f2b4-6b29-48dc-a3d7-4b6430880fce", "body": "Reads well.", "teacher": "Teacher Example", "createdAt": "2027-01-04T21:00:00.000Z" }],
  "money": { "balanceCents": 1500, "lines": [{ "id": "...", "studentId": "d9cbcf81-bc8a-4df2-8b36-e8902323931e", "classId": "7347f2b4-6b29-48dc-a3d7-4b6430880fce", "kind": "class", "cents": 1500, "date": "2027-01-04", "method": null, "description": "" }] }
}
```
