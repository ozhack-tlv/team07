import "server-only";
import { sql } from "@/lib/db";
import { hourOverlapsBreak } from "@/lib/breaks";
import {
  type Booking,
  type BookingStatus,
  type Facility,
  type FacilityType,
  addDays,
  hourNowIL,
  priceFor,
  todayIL,
} from "@/lib/constants";

// OzSpace data layer: every database query lives here.
// To move to another backend later, replace only this file.

export type Filters = { q?: string; type?: string; maxPrice?: number; minCapacity?: number };

export async function listFacilities(f: Filters = {}, includeInactive = false): Promise<Facility[]> {
  const q = f.q?.trim() ? `%${f.q.trim()}%` : null;
  const rows = await sql`
    select id, name, type, description, capacity, price_per_hour, open_hour, close_hour, equipment, active, break_free
    from facilities
    where (${includeInactive} or active)
      and (${q}::text is null or name ilike ${q} or description ilike ${q})
      and (${f.type ?? null}::text is null or type = ${f.type ?? null})
      and (${f.maxPrice ?? null}::int is null or price_per_hour <= ${f.maxPrice ?? null})
      and (${f.minCapacity ?? null}::int is null or capacity >= ${f.minCapacity ?? null})
    order by id`;
  return rows as Facility[];
}

export async function getFacility(id: number): Promise<Facility | null> {
  if (!Number.isInteger(id)) return null;
  const rows = await sql`
    select id, name, type, description, capacity, price_per_hour, open_hour, close_hour, equipment, active, break_free
    from facilities where id = ${id}`;
  return (rows[0] as Facility) ?? null;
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
  date: string;
  start: number;
  end: number;
};

export async function createBooking(b: NewBooking): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const facility = await getFacility(b.facilityId);
  if (!facility || !facility.active) return { ok: false, error: "המתקן לא נמצא" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date)) return { ok: false, error: "תאריך לא תקין" };
  const today = todayIL();
  if (b.date < today || (b.date === today && b.start <= hourNowIL())) return { ok: false, error: "אי אפשר להזמין זמן שכבר עבר" };
  if (b.start < facility.open_hour || b.end > facility.close_hour || b.end <= b.start) {
    return { ok: false, error: "השעות שנבחרו מחוץ לשעות הפעילות של המתקן" };
  }
  // Paid court rental is only OUTSIDE the school breaks (breaks are free and booked separately).
  if ((facility.type === "basketball" || facility.type === "football") && Array.from({ length: b.end - b.start }, (_, i) => b.start + i).some((h) => hourOverlapsBreak(h, b.date))) {
    return { ok: false, error: "השכרה בתשלום אפשרית רק מחוץ לשעות ההפסקות (09:50–10:20, 11:50–12:10, 13:30–13:50)" };
  }
  const total = priceFor(facility.price_per_hour, b.end - b.start).total;
  try {
    const rows = await sql`
      insert into bookings (facility_id, customer_name, email, phone, purpose, booking_date, start_hour, end_hour, total_price)
      select ${facility.id}, ${b.name}, ${b.email.toLowerCase()}, ${b.phone}, ${b.purpose}, ${b.date}::date, ${b.start}, ${b.end}, ${total}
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
      b.purpose, b.booking_date::text as booking_date, b.start_hour, b.end_hour, b.total_price, b.status,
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
      b.purpose, b.booking_date::text as booking_date, b.start_hour, b.end_hour, b.total_price, b.status,
      b.admin_note, b.created_at
    from bookings b join facilities f on f.id = b.facility_id
    where (${status ?? null}::text is null or b.status = ${status ?? null})
    order by (b.status = 'pending') desc, b.booking_date desc, b.start_hour`;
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
    sql`select f.name, count(*)::int as bookings, sum(b.total_price)::int as revenue
        from bookings b join facilities f on f.id = b.facility_id
        where b.status = 'approved' group by f.name order by revenue desc limit 5`,
    sql`select booking_date::text as date, sum(total_price)::int as revenue from bookings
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

export type FacilityInput = Omit<Facility, "id" | "active" | "break_free"> & { type: FacilityType };

export async function saveFacility(id: number | null, f: FacilityInput, active = true) {
  if (id) {
    await sql`update facilities set name=${f.name}, type=${f.type}, description=${f.description}, capacity=${f.capacity},
      price_per_hour=${f.price_per_hour}, open_hour=${f.open_hour}, close_hour=${f.close_hour}, equipment=${f.equipment}, active=${active}
      where id=${id}`;
  } else {
    await sql`insert into facilities (name,type,description,capacity,price_per_hour,open_hour,close_hour,equipment)
      values (${f.name},${f.type},${f.description},${f.capacity},${f.price_per_hour},${f.open_hour},${f.close_hour},${f.equipment})`;
  }
}

export async function deleteFacility(id: number) {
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
