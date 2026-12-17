import "server-only";
import { sql } from "@/lib/db";
import { hourOverlapsBreak } from "@/lib/breaks";
import { deleteOwnerMedia } from "@/lib/media";
import {
  type Booking,
  type BookingStatus,
  type Facility,
  type FacilityType,
  type Location,
  addDays,
  hourNowIL,
  priceFor,
  splitList,
  todayIL,
} from "@/lib/constants";

// OzSpace data layer: every database query lives here.
// To move to another backend later, replace only this file.

export type Filters = { q?: string; type?: string; types?: string[]; maxPrice?: number; minCapacity?: number };

export async function listFacilities(f: Filters = {}, includeInactive = false): Promise<Facility[]> {
  const q = f.q?.trim() ? `%${f.q.trim()}%` : null;
  const types = f.types ?? (f.type ? [f.type] : null);
  const rows = await sql`
    select id, name, type, description, capacity, price_per_hour, open_hour, close_hour, equipment, active, break_free, location, activities,
      (select m.id from media m where m.owner_kind = 'facility' and m.owner_id = facilities.id order by m.is_main desc, m.sort_order, m.id limit 1) as image_id,
      (select m.alt from media m where m.owner_kind = 'facility' and m.owner_id = facilities.id order by m.is_main desc, m.sort_order, m.id limit 1) as image_alt
    from facilities
    where (${includeInactive} or active)
      and (${q}::text is null or name ilike ${q} or description ilike ${q})
      and (${types}::text[] is null or type = any(${types}::text[]))
      and (${f.maxPrice ?? null}::int is null or price_per_hour is null or price_per_hour <= ${f.maxPrice ?? null})
      and (${f.minCapacity ?? null}::int is null or capacity >= ${f.minCapacity ?? null})
    order by case type when 'court' then 1 when 'classroom' then 3 when 'lab' then 5 else 4 end, id`;
  return rows as Facility[];
}

export async function getFacility(id: number): Promise<Facility | null> {
  if (!Number.isInteger(id)) return null;
  const rows = await sql`
    select id, name, type, description, capacity, price_per_hour, open_hour, close_hour, equipment, active, break_free, location, activities,
      (select m.id from media m where m.owner_kind = 'facility' and m.owner_id = facilities.id order by m.is_main desc, m.sort_order, m.id limit 1) as image_id,
      (select m.alt from media m where m.owner_kind = 'facility' and m.owner_id = facilities.id order by m.is_main desc, m.sort_order, m.id limit 1) as image_alt
    from facilities where id = ${id}`;
  return (rows[0] as Facility) ?? null;
}

// Today's availability badge for catalog cards: "open" | "full" | "closed".
export type DayStatus = "open" | "full" | "closed";
export async function availabilityToday(facilities: Facility[]): Promise<Map<number, DayStatus>> {
  const today = todayIL();
  const [booked, blocked] = await Promise.all([
    sql`select facility_id, start_hour, end_hour from bookings where booking_date = ${today}::date and status in ('pending','approved')`,
    sql`select facility_id from blocked_dates where blocked_date = ${today}::date`,
  ]);
  const closedAll = blocked.some((b) => b.facility_id === null);
  const closedIds = new Set(blocked.filter((b) => b.facility_id !== null).map((b) => Number(b.facility_id)));
  const nowH = hourNowIL();
  const out = new Map<number, DayStatus>();
  for (const f of facilities) {
    const id = Number(f.id);
    if (closedAll || closedIds.has(id)) { out.set(id, "closed"); continue; }
    const taken = new Set<number>();
    for (const b of booked) if (Number(b.facility_id) === id) for (let h = b.start_hour; h < b.end_hour; h++) taken.add(h);
    let free = 0;
    for (let h = f.open_hour; h < f.close_hour; h++) {
      if (h <= nowH || taken.has(h)) continue;
      if (f.type === "court" && hourOverlapsBreak(h, today)) continue;
      free++;
    }
    out.set(id, free > 0 ? "open" : "full");
  }
  return out;
}

export type Availability = {
  booked: { date: string; start: number; end: number }[];
  blocked: { date: string; reason: string }[];
};

export async function getAvailability(facilityId: number, days = 90): Promise<Availability> {
  const from = todayIL();
  const to = addDays(from, days);
  const booked = await sql`
    select booking_date::text as date, start_hour as start, end_hour as "end" from bookings
    where facility_id = ${facilityId} and status in ('pending','approved')
      and booking_date between ${from}::date and ${to}::date`;
  const blocked = await sql`
    select blocked_date::text as date, reason from blocked_dates
    where (facility_id is null or facility_id = ${facilityId})
      and blocked_date between ${from}::date and ${to}::date`;
  return { booked, blocked } as Availability;
}

export type NewBooking = {
  facilityId: number;
  name: string;
  email: string;
  phone: string;
  purpose: string;
  activity: string;
  date: string;
  start: number;
  end: number;
};

export async function createBooking(b: NewBooking): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const facility = await getFacility(b.facilityId);
  if (!facility || !facility.active) return { ok: false, error: "המתקן לא נמצא" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date)) return { ok: false, error: "תאריך לא תקין" };

  // Activity rule: a facility with supported activities needs one of them. A court is ONE physical resource,
  // so a booking for any activity blocks the whole court (the overlap constraint is per facility).
  const activities = splitList(facility.activities);
  if (activities.length > 0 && !activities.includes(b.activity)) {
    return { ok: false, error: `המתקן הזה תומך רק ב: ${activities.join(", ")}` };
  }
  const activity = activities.length > 0 ? b.activity : "";

  const today = todayIL();
  if (b.date < today || (b.date === today && b.start <= hourNowIL())) return { ok: false, error: "אי אפשר להזמין זמן שכבר עבר" };
  if (b.start < facility.open_hour || b.end > facility.close_hour || b.end <= b.start) {
    return { ok: false, error: "השעות שנבחרו מחוץ לשעות הפעילות של המתקן" };
  }
  // Paid court rental is only OUTSIDE the school breaks (breaks are free and booked separately).
  if (facility.type === "court" && Array.from({ length: b.end - b.start }, (_, i) => b.start + i).some((h) => hourOverlapsBreak(h, b.date))) {
    return { ok: false, error: "השכרה בתשלום אפשרית רק מחוץ לשעות ההפסקות (09:50–10:20, 11:50–12:10, 13:30–13:50)" };
  }
  const total = priceFor(facility.price_per_hour, b.end - b.start).total; // null while no price is configured
  try {
    const rows = await sql`
      insert into bookings (facility_id, customer_name, email, phone, purpose, activity, booking_date, start_hour, end_hour, total_price)
      select ${facility.id}, ${b.name}, ${b.email.toLowerCase()}, ${b.phone}, ${b.purpose}, ${activity}, ${b.date}::date, ${b.start}, ${b.end}, ${total}
      where not exists (
        select 1 from blocked_dates d
        where (d.facility_id is null or d.facility_id = ${facility.id}) and d.blocked_date = ${b.date}::date)
      returning id`;
    if (!rows.length) return { ok: false, error: "התאריך חסום להשכרה" };
    return { ok: true, id: Number(rows[0].id) };
  } catch (e) {
    const err = e as { code?: string; message?: string };
    if (err.code === "23P01" || /no_overlapping_bookings/.test(err.message ?? "")) {
      return { ok: false, error: "החלון שבחרתם כבר תפוס. בחרו שעות אחרות." };
    }
    throw e;
  }
}

export async function bookingsByEmail(email: string): Promise<Booking[]> {
  const rows = await sql`
    select b.id, b.facility_id, f.name as facility_name, f.type as facility_type, b.customer_name, b.email, b.phone,
      b.purpose, b.activity, b.booking_date::text as booking_date, b.start_hour, b.end_hour, b.total_price, b.status,
      b.admin_note, b.created_at
    from bookings b join facilities f on f.id = b.facility_id
    where lower(b.email) = ${email.toLowerCase()}
    order by b.booking_date desc, b.start_hour desc`;
  return rows as Booking[];
}

export async function cancelBooking(id: number, email: string) {
  const rows = await sql`
    update bookings set status = 'cancelled'
    where id = ${id} and lower(email) = ${email.toLowerCase()} and status in ('pending','approved')
    returning id`;
  return rows.length > 0;
}

// ---------- admin ----------

export async function allBookings(status?: string): Promise<Booking[]> {
  const rows = await sql`
    select b.id, b.facility_id, f.name as facility_name, f.type as facility_type, b.customer_name, b.email, b.phone,
      b.purpose, b.activity, b.booking_date::text as booking_date, b.start_hour, b.end_hour, b.total_price, b.status,
      b.admin_note, b.created_at
    from bookings b join facilities f on f.id = b.facility_id
    where (${status ?? null}::text is null or b.status = ${status ?? null})
    order by (b.status = 'pending') desc, b.booking_date desc, b.start_hour
    limit 300`;
  return rows as Booking[];
}

export async function setBookingStatus(id: number, status: BookingStatus, note = ""): Promise<{ ok: boolean; error?: string }> {
  try {
    const rows = await sql`update bookings set status = ${status}, admin_note = ${note} where id = ${id} returning id`;
    return { ok: rows.length > 0 };
  } catch (e) {
    if ((e as { code?: string }).code === "23P01") return { ok: false, error: "קיימת הזמנה מאושרת או ממתינה אחרת באותו זמן" };
    throw e;
  }
}

export type Stats = {
  revenue: number;
  pendingRevenue: number;
  counts: Record<BookingStatus, number>;
  monthRevenue: number;
  topFacilities: { name: string; bookings: number; revenue: number }[];
  byDay: { date: string; revenue: number }[];
};

export async function getStats(): Promise<Stats> {
  const [totals, top, days] = await Promise.all([
    sql`select status, count(*)::int as n, coalesce(sum(total_price),0)::int as sum,
        coalesce(sum(total_price) filter (where date_trunc('month', booking_date) = date_trunc('month', current_date)),0)::int as month
        from bookings group by status`,
    sql`select f.name, count(*)::int as bookings, coalesce(sum(b.total_price),0)::int as revenue
        from bookings b join facilities f on f.id = b.facility_id
        where b.status = 'approved' group by f.name order by revenue desc, bookings desc limit 5`,
    sql`select booking_date::text as date, coalesce(sum(total_price),0)::int as revenue from bookings
        where status = 'approved' and booking_date between current_date - 13 and current_date
        group by booking_date order by booking_date`,
  ]);
  const counts = { pending: 0, approved: 0, rejected: 0, cancelled: 0 } as Record<BookingStatus, number>;
  let revenue = 0, pendingRevenue = 0, monthRevenue = 0;
  for (const r of totals) {
    counts[r.status as BookingStatus] = r.n;
    if (r.status === "approved") { revenue = r.sum; monthRevenue = r.month; }
    if (r.status === "pending") pendingRevenue = r.sum;
  }
  return { revenue, pendingRevenue, counts, monthRevenue, topFacilities: top as Stats["topFacilities"], byDay: days as Stats["byDay"] };
}

export type FacilityInput = {
  name: string;
  type: FacilityType;
  description: string;
  capacity: number | null;
  price_per_hour: number | null;
  open_hour: number;
  close_hour: number;
  equipment: string;
  location: Location | null;
  activities: string;
};

export async function saveFacility(id: number | null, f: FacilityInput, active = true, units = 1) {
  if (id) {
    await sql`update facilities set name=${f.name}, type=${f.type}, description=${f.description}, capacity=${f.capacity},
      price_per_hour=${f.price_per_hour}, open_hour=${f.open_hour}, close_hour=${f.close_hour}, equipment=${f.equipment},
      location=${f.location}, activities=${f.activities}, active=${active}
      where id=${id}`;
    return;
  }
  // Several identical physical units (e.g. "כיתה 49".."כיתה 52"): each one becomes its own facility with its own calendar.
  const n = Math.min(Math.max(units, 1), 60);
  for (let i = 1; i <= n; i++) {
    const name = n > 1 ? `${f.name} ${i}` : f.name;
    await sql`insert into facilities (name,type,description,capacity,price_per_hour,open_hour,close_hour,equipment,location,activities,break_free)
      values (${name},${f.type},${f.description},${f.capacity},${f.price_per_hour},${f.open_hour},${f.close_hour},${f.equipment},${f.location},${f.activities},${f.type === "court"})`;
  }
}

export async function deleteFacility(id: number) {
  await deleteOwnerMedia("facility", id);
  await sql`delete from facilities where id = ${id}`;
}

export type Block = { id: number; facility_id: number | null; facility_name: string | null; date: string; reason: string };

export async function listBlocks(): Promise<Block[]> {
  const rows = await sql`
    select d.id, d.facility_id, f.name as facility_name, d.blocked_date::text as date, d.reason
    from blocked_dates d left join facilities f on f.id = d.facility_id
    where d.blocked_date >= current_date order by d.blocked_date`;
  return rows as Block[];
}

export async function addBlock(facilityId: number | null, date: string, reason: string) {
  await sql`insert into blocked_dates (facility_id, blocked_date, reason) values (${facilityId}, ${date}::date, ${reason})`;
}

export async function removeBlock(id: number) {
  await sql`delete from blocked_dates where id = ${id}`;
}
