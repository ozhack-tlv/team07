-- Real school inventory. Prices and capacities are NOT invented: they stay empty until an admin sets them.
-- Removes the old demo facilities (and, by cascade, their demo bookings and break reservations).

delete from facilities;

alter table facilities drop constraint facilities_type_check;

alter table facilities add constraint facilities_type_check check (type in ('court','classroom','auditorium','meeting','studio','lab','art'));

alter table facilities alter column price_per_hour drop not null;

alter table facilities alter column capacity drop not null;

alter table facilities alter column capacity drop default;

alter table facilities add column location text check (location in ('indoor','outdoor'));

alter table facilities add column activities text not null default '';

alter table bookings alter column total_price drop not null;

alter table bookings add column activity text not null default '';

create table media (
  id bigint generated always as identity primary key,
  owner_kind text not null check (owner_kind in ('facility','equipment')),
  owner_id bigint not null,
  alt text not null default '',
  is_main boolean not null default false,
  sort_order int not null default 0,
  content_type text not null,
  size_bytes int not null,
  data bytea not null,
  created_at timestamptz not null default now()
);

create index media_owner_idx on media (owner_kind, owner_id);

delete from equipment_loans;

delete from equipment_items;

drop index one_active_loan_per_item;

alter table equipment_items add column quantity int not null default 0 check (quantity >= 0);

alter table equipment_loans add column unit_no int not null default 1;

create unique index one_active_loan_per_unit on equipment_loans (item_id, unit_no) where returned_at is null;

insert into equipment_items (name, category, quantity) values
('שולחן טניס שולחן', 'טניס שולחן', 2),
('כדורסל', 'כדורסל', 0),
('כדורגל', 'כדורגל', 0),
('קונוסים', 'אימון', 0);

insert into facilities (name, type, description, location, activities, break_free) values
('מגרש 1 – מגרש רב-תכליתי מקורה', 'court', 'מגרש מקורה לכדורסל ולכדורגל. שתי הפעילויות חולקות את אותו מגרש פיזי ולא יכולות להתקיים במקביל.', 'indoor', 'כדורסל,כדורגל', true),
('מגרש 2 – מגרש כדורגל חיצוני', 'court', 'מגרש כדורגל חיצוני. מיועד לכדורגל בלבד.', 'outdoor', 'כדורגל', true),
('מגרש 3 – מגרש רב-תכליתי חיצוני', 'court', 'מגרש חיצוני לכדורסל ולכדורגל. שתי הפעילויות חולקות את אותו מגרש פיזי ולא יכולות להתקיים במקביל.', 'outdoor', 'כדורסל,כדורגל', true),
('אודיטוריום', 'auditorium', 'אולם אירועים והרצאות.', null, '', false),
('חדר ישיבות', 'meeting', 'חדר ישיבות.', null, '', false),
('אולפן ריקוד', 'studio', 'אולפן לריקוד ולתנועה.', 'indoor', '', false),
('כיתת אמנות', 'art', 'כיתה ליצירה ולאמנות.', null, '', false);

insert into facilities (name, type, description) select 'מעבדת מחשבים ' || n, 'lab', 'מעבדת מחשבים מספר ' || n || '.' from generate_series(1, 3) as n;

insert into facilities (name, type, description) select 'כיתה ' || n, 'classroom', 'כיתה מספר ' || n || '.' from generate_series(1, 48) as n;
