-- The two logins. Create them first (their passwords are set outside this file): avenir_site, avenir_admin.
-- The public website cannot read the staff, their authenticators, the audit log, staff-only notes or the staff notes on a registration.
begin;
revoke all on all tables in schema centre from avenir_site, avenir_admin;
grant usage on schema centre to avenir_site, avenir_admin;

grant select, insert, update on centre.accounts to avenir_site;
grant select, insert, update, delete on centre.account_sessions, centre.email_codes to avenir_site;
grant select, insert, update on centre.students to avenir_site;
grant insert (source, submission_id, account_id, student_id, contact_name, contact_email, contact_phone, language, course_id, course_title, answers) on centre.registrations to avenir_site;
grant update (status, updated_at) on centre.registrations to avenir_site; -- a family withdraws its own
grant select (id, submission_id, account_id, student_id, contact_email, course_id, course_title, status, created_at) on centre.registrations to avenir_site;
grant select, insert, update on centre.appointments to avenir_site;
grant select on centre.class_info, centre.sessions, centre.enrolments, centre.announcements to avenir_site;
grant select (session_id, student_id, mark) on centre.attendance to avenir_site;
grant select on centre.money_lines to avenir_site;
grant execute on function centre.card_paid(uuid, int, text), centre.card_refunded(text, int) to avenir_site; -- the only way it writes money
create or replace view centre.shared_notes as
  select n.id, n.student_id, n.class_id, n.body, n.created_at, s.name as teacher
  from centre.notes n join centre.staff s on s.id = n.written_by where n.shared;
grant select on centre.shared_notes to avenir_site;

grant select, insert, update on all tables in schema centre to avenir_admin;
grant execute on function centre.delete_student(uuid), centre.delete_family(uuid) to avenir_admin; -- the only way it deletes a person
grant delete on centre.staff_totp, centre.staff_sessions, centre.account_sessions to avenir_admin;
revoke all on centre.email_codes from avenir_admin; -- the families' codes open nothing on the staff side
revoke update on centre.audit_log from avenir_admin; -- append only
commit;
