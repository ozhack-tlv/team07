-- Teacher accounts and teacher-managed court reservations during breaks.
-- Replaces the old student booking: reservations now belong to a teacher.

create table teachers (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  password_hash text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index teachers_email_idx on teachers (lower(email));

alter table break_reservations add column teacher_id bigint references teachers(id);

alter table break_reservations add column note text not null default '';

alter table break_reservations alter column student_name set default '';

update break_reservations set status = 'cancelled' where status = 'reserved' and teacher_id is null;
