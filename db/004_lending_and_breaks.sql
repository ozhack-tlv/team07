-- Equipment lending, free court use during breaks, and separation from paid rentals.

alter table facilities add column break_free boolean not null default false;

update facilities set break_free = true where type in ('basketball','football');

delete from facilities where type = 'equipment';

alter table facilities drop constraint facilities_type_check;

alter table facilities add constraint facilities_type_check check (type in ('classroom','basketball','football','auditorium','meeting','other'));

create table equipment_items (
  id bigint generated always as identity primary key,
  name text not null,
  category text not null default 'כללי',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table equipment_loans (
  id bigint generated always as identity primary key,
  batch uuid not null,
  item_id bigint not null references equipment_items(id),
  student_name text not null,
  student_id text not null,
  class_name text not null default '',
  loan_date date not null,
  break_no int not null check (break_no between 1 and 3),
  borrowed_at timestamptz not null,
  due_at timestamptz not null,
  returned_at timestamptz
);

create unique index one_active_loan_per_item on equipment_loans (item_id) where returned_at is null;

create index equipment_loans_batch_idx on equipment_loans (batch);

create table break_reservations (
  id bigint generated always as identity primary key,
  facility_id bigint not null references facilities(id) on delete cascade,
  reservation_date date not null,
  break_no int not null check (break_no between 1 and 3),
  student_name text not null,
  class_name text not null default '',
  status text not null default 'reserved' check (status in ('reserved','cancelled')),
  created_at timestamptz not null default now()
);

create unique index one_break_reservation on break_reservations (facility_id, reservation_date, break_no) where status = 'reserved';

insert into equipment_items (name, category) values
('כדורסל #1', 'כדורסל'), ('כדורסל #2', 'כדורסל'), ('כדורסל #3', 'כדורסל'),
('כדורגל #1', 'כדורגל'), ('כדורגל #2', 'כדורגל'), ('כדורגל #3', 'כדורגל'),
('כדורעף #1', 'כדורעף'), ('כדורעף #2', 'כדורעף'),
('מחבטי טניס שולחן (זוג) #1', 'טניס שולחן'), ('מחבטי טניס שולחן (זוג) #2', 'טניס שולחן'),
('חבל קפיצה #1', 'כושר'), ('חבל קפיצה #2', 'כושר'),
('פריסבי #1', 'משחקי חצר'), ('פריסבי #2', 'משחקי חצר');

insert into equipment_loans (batch, item_id, student_name, student_id, class_name, loan_date, break_no, borrowed_at, due_at, returned_at) values
(gen_random_uuid(), 1, 'נועם בן דוד', '312456783', 'י״א 2', current_date, 1, now() - interval '3 hours', now() - interval '2 hours 30 minutes', null),
(gen_random_uuid(), 4, 'יובל מרום', '204589170', 'י׳ 1', current_date - 1, 2, now() - interval '1 day', now() - interval '1 day' + interval '20 minutes', now() - interval '1 day' + interval '15 minutes'),
(gen_random_uuid(), 7, 'תמר שגיא', '305712630', 'י״ב 3', current_date - 2, 3, now() - interval '2 days', now() - interval '2 days' + interval '20 minutes', now() - interval '2 days' + interval '18 minutes');

insert into break_reservations (facility_id, reservation_date, break_no, student_name, class_name)
select f.id, current_date + ((7 - extract(dow from current_date)::int) % 7), 2, 'איתי רוזן', 'י״א 1'
from facilities f where f.name = 'מגרש כדורסל חיצוני';

insert into break_reservations (facility_id, reservation_date, break_no, student_name, class_name)
select f.id, current_date + ((7 - extract(dow from current_date)::int) % 7), 3, 'שירה אביב', 'י׳ 3'
from facilities f where f.name = 'מגרש כדורגל דשא סינתטי';
