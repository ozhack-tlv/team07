-- OzSpace: facilities, bookings and blocked dates.
-- Each statement ends with a semicolon at the end of a line.

create extension if not exists btree_gist;

create table facilities (
  id bigint generated always as identity primary key,
  name text not null,
  type text not null check (type in ('classroom','basketball','football','auditorium','meeting','other','equipment')),
  description text not null default '',
  capacity int not null default 0,
  price_per_hour int not null check (price_per_hour >= 0),
  open_hour int not null default 8 check (open_hour between 0 and 23),
  close_hour int not null default 22 check (close_hour between 1 and 24),
  equipment text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (close_hour > open_hour)
);

create table bookings (
  id bigint generated always as identity primary key,
  facility_id bigint not null references facilities(id) on delete cascade,
  customer_name text not null,
  email text not null,
  phone text not null,
  purpose text not null default '',
  booking_date date not null,
  start_hour int not null check (start_hour between 0 and 23),
  end_hour int not null check (end_hour between 1 and 24),
  total_price int not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  check (end_hour > start_hour),
  constraint no_overlapping_bookings exclude using gist (
    facility_id with =,
    booking_date with =,
    int4range(start_hour, end_hour) with &&
  ) where (status in ('pending','approved'))
);

create index bookings_email_idx on bookings (lower(email));

create table blocked_dates (
  id bigint generated always as identity primary key,
  facility_id bigint references facilities(id) on delete cascade,
  blocked_date date not null,
  reason text not null default '',
  created_at timestamptz not null default now()
);
