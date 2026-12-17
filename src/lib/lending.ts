import "server-only";
import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import { BREAKS, type Now, breakEnded, currentBreak, getBreak, isSchoolDay, isValidIsraeliId, realNowIL } from "@/lib/breaks";
import type { Facility } from "@/lib/constants";

// Equipment lending + free court use during breaks. Separate from paid rentals in data.ts.

// Time source. OZSPACE_FAKE_NOW="YYYY-MM-DDTHH:MM" (Israel time) works only outside production, for testing.
export function serverNow(): Now {
  const fake = process.env.NODE_ENV !== "production" ? process.env.OZSPACE_FAKE_NOW : undefined;
  const m = fake?.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/);
  return m ? { date: m[1], minutes: Number(m[2]) * 60 + Number(m[3]) } : realNowIL();
}

const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

async function dayIsBlocked(date: string, facilityId: number | null) {
  const rows = await sql`select 1 from blocked_dates where blocked_date = ${date}::date
    and (facility_id is null or facility_id = ${facilityId})`;
  return rows.length > 0;
}

// ---------- equipment (lending by available quantity; every unit is tracked individually) ----------

export type EquipmentItem = {
  id: number; name: string; category: string; active: boolean;
  quantity: number; borrowed: number; available: number;
  image_id: number | string | null; image_alt: string | null;
};

export async function listEquipment(includeInactive = false): Promise<EquipmentItem[]> {
  const rows = await sql`
    select i.id, i.name, i.category, i.active, i.quantity,
      (select count(*)::int from equipment_loans l where l.item_id = i.id and l.returned_at is null) as borrowed,
      (select m.id from media m where m.owner_kind = 'equipment' and m.owner_id = i.id order by m.is_main desc, m.sort_order, m.id limit 1) as image_id,
      (select m.alt from media m where m.owner_kind = 'equipment' and m.owner_id = i.id order by m.is_main desc, m.sort_order, m.id limit 1) as image_alt
    from equipment_items i where (${includeInactive} or i.active) order by i.id`;
  return rows.map((r) => ({ ...r, available: Math.max(0, Number(r.quantity) - Number(r.borrowed)) })) as EquipmentItem[];
}

export type BorrowResult =
  | { ok: true; items: string[]; breakNo: number; dueTime: string }
  | { ok: false; error: string };

export async function borrowEquipment(input: { items: { itemId: number; qty: number }[]; name: string; idNumber: string; className: string }): Promise<BorrowResult> {
  const now = serverNow();
  const brk = currentBreak(now);
  if (!brk) return { ok: false, error: "השאלת ציוד אפשרית רק בזמן הפסקה (09:50–10:20, 11:50–12:10, 13:30–13:50) בימים א׳–ה׳" };
  if (await dayIsBlocked(now.date, null)) return { ok: false, error: "בית הספר סגור היום, אין השאלות" };
  if (input.name.trim().length < 2) return { ok: false, error: "נא למלא שם מלא" };
  if (!isValidIsraeliId(input.idNumber)) return { ok: false, error: "מספר תעודת הזהות לא תקין" };

  const wanted = new Map<number, number>();
  for (const i of input.items) {
    if (Number.isInteger(i.itemId) && Number.isInteger(i.qty) && i.qty > 0) wanted.set(i.itemId, (wanted.get(i.itemId) ?? 0) + i.qty);
  }
  const total = [...wanted.values()].reduce((a, b) => a + b, 0);
  if (total === 0) return { ok: false, error: "נא לבחור לפחות פריט אחד" };
  if (total > 6) return { ok: false, error: "אפשר לשאול עד 6 יחידות בבת אחת" };

  const current = await listEquipment();
  for (const [id, qty] of wanted) {
    const it = current.find((c) => Number(c.id) === id);
    if (!it) return { ok: false, error: "אחד הפריטים לא קיים" };
    if (it.quantity === 0) return { ok: false, error: `הכמות של "${it.name}" טרם הוגדרה` };
    if (qty > it.available) return { ok: false, error: it.available === 0 ? `"${it.name}" כבר הושאל כולו` : `נשארו רק ${it.available} יחידות של "${it.name}"` };
  }

  const batch = randomUUID();
  const borrowedAt = `${now.date} ${hhmm(now.minutes)}`;
  const dueAt = `${now.date} ${brk.end}`;
  const entries = [...wanted.entries()];
  try {
    // Each unit gets the lowest free unit number; a unique index per (item, unit) guarantees no unit is lent twice.
    const results = await sql.transaction(
      entries.map(
        ([id, qty]) => sql`insert into equipment_loans (batch, item_id, unit_no, student_name, student_id, class_name, loan_date, break_no, borrowed_at, due_at)
          select ${batch}::uuid, ${id}, u.n, ${input.name.trim()}, ${input.idNumber.padStart(9, "0")}, ${input.className.trim()}, ${now.date}::date, ${brk.no},
            (${borrowedAt}::timestamp at time zone 'Asia/Jerusalem'), (${dueAt}::timestamp at time zone 'Asia/Jerusalem')
          from generate_series(1, (select quantity from equipment_items where id = ${id} and active)) as u(n)
          where not exists (select 1 from equipment_loans l where l.item_id = ${id} and l.unit_no = u.n and l.returned_at is null)
          order by u.n limit ${qty}
          returning id`,
      ),
    );
    if (results.some((r, i) => (r as unknown[]).length !== entries[i][1])) {
      await sql`delete from equipment_loans where batch = ${batch}::uuid`;
      return { ok: false, error: "הציוד נתפס בינתיים על ידי מישהו אחר. רעננו את הדף ובחרו שוב." };
    }
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { ok: false, error: "הציוד כבר הושאל למישהו אחר. רעננו את הדף ובחרו שוב." };
    throw e;
  }
  return { ok: true, items: entries.map(([id, q]) => `${current.find((c) => Number(c.id) === id)!.name} × ${q}`), breakNo: brk.no, dueTime: brk.end };
}

export type Loan = {
  id: number;
  batch: string;
  item_name: string;
  unit_no: number;
  quantity: number;
  category: string;
  student_name: string;
  student_id: string;
  class_name: string;
  break_no: number;
  borrowed_at: string;
  due_at: string;
  returned_at: string | null;
  overdue: boolean;
};

export async function activeLoans(): Promise<Loan[]> {
  const rows = await sql`select l.id, l.batch::text as batch, i.name as item_name, l.unit_no, i.quantity, i.category, l.student_name, l.student_id, l.class_name,
    l.break_no, l.borrowed_at, l.due_at, l.returned_at, (l.returned_at is null and l.due_at < now()) as overdue
    from equipment_loans l join equipment_items i on i.id = l.item_id
    where l.returned_at is null order by l.borrowed_at desc, l.id`;
  return rows as Loan[];
}

export async function loanHistory(limit = 100): Promise<Loan[]> {
  const rows = await sql`select l.id, l.batch::text as batch, i.name as item_name, l.unit_no, i.quantity, i.category, l.student_name, l.student_id, l.class_name,
    l.break_no, l.borrowed_at, l.due_at, l.returned_at, (l.returned_at is null and l.due_at < now()) as overdue
    from equipment_loans l join equipment_items i on i.id = l.item_id
    where l.returned_at is not null order by l.returned_at desc limit ${limit}`;
  return rows as Loan[];
}

export async function returnLoan(id: number) {
  await sql`update equipment_loans set returned_at = now() where id = ${id} and returned_at is null`;
}

export async function returnBatch(batch: string) {
  await sql`update equipment_loans set returned_at = now() where batch = ${batch}::uuid and returned_at is null`;
}

export async function addEquipmentItem(name: string, category: string, quantity: number) {
  await sql`insert into equipment_items (name, category, quantity) values (${name}, ${category || "כללי"}, ${Math.max(0, quantity)})`;
}

export async function setEquipmentQuantity(id: number, quantity: number) {
  await sql`update equipment_items set quantity = ${Math.max(0, quantity)} where id = ${id}`;
}

export async function setEquipmentActive(id: number, active: boolean) {
  await sql`update equipment_items set active = ${active} where id = ${id}`;
}

// ---------- free court use during breaks ----------

export async function listBreakCourts(includeDisabled = false): Promise<Facility[]> {
  const rows = await sql`
    select id, name, type, description, capacity, price_per_hour, open_hour, close_hour, equipment, active, break_free, location, activities, null::bigint as image_id, null::text as image_alt
    from facilities where active and type = 'court' and (${includeDisabled} or break_free) order by id`;
  return rows as Facility[];
}

// Court reservations during breaks belong to teachers (teacher_id). Old student rows (teacher_id null) are kept as history.
export type BreakReservation = {
  id: number; facility_id: number; facility_name: string; date: string; break_no: number;
  teacher_id: number | null; teacher_name: string; note: string; status: "reserved" | "cancelled"; created_at: string;
};

const toReservation = (r: Record<string, unknown>): BreakReservation => ({
  id: Number(r.id), facility_id: Number(r.facility_id), facility_name: String(r.facility_name), date: String(r.date), break_no: Number(r.break_no),
  teacher_id: r.teacher_id == null ? null : Number(r.teacher_id), teacher_name: String(r.teacher_name ?? ""), note: String(r.note ?? ""),
  status: r.status as BreakReservation["status"], created_at: String(r.created_at),
});

// Active reservations in a date range (inclusive), for the weekly schedule.
export async function reservationsBetween(from: string, to: string): Promise<BreakReservation[]> {
  const rows = await sql`select r.id, r.facility_id, f.name as facility_name, r.reservation_date::text as date, r.break_no,
    r.teacher_id, coalesce(t.name, nullif(r.student_name, ''), '') as teacher_name, r.note, r.status, r.created_at
    from break_reservations r join facilities f on f.id = r.facility_id left join teachers t on t.id = r.teacher_id
    where r.reservation_date between ${from}::date and ${to}::date and r.status = 'reserved'`;
  return rows.map(toReservation);
}

export async function blockedBetween(from: string, to: string): Promise<{ all: Set<string>; byCourt: Set<string> }> {
  const rows = await sql`select facility_id, blocked_date::text as d from blocked_dates where blocked_date between ${from}::date and ${to}::date`;
  const all = new Set<string>(), byCourt = new Set<string>();
  for (const r of rows) (r.facility_id === null ? all : byCourt).add(r.facility_id === null ? String(r.d) : `${Number(r.facility_id)}|${r.d}`);
  return { all, byCourt };
}

export async function blockedFor(date: string): Promise<{ all: boolean; courts: number[] }> {
  const rows = await sql`select facility_id from blocked_dates where blocked_date = ${date}::date`;
  return { all: rows.some((r) => r.facility_id === null), courts: rows.filter((r) => r.facility_id !== null).map((r) => Number(r.facility_id)) };
}

export const MAX_DAYS_AHEAD = 60;

type Slot = { facilityId: number; date: string; breakNo: number; note: string };
type Result = { ok: true } | { ok: false; error: string };

// Shared checks for creating or moving a reservation. The database unique index is the final guard against double booking.
async function checkSlot(input: Slot): Promise<{ ok: true; facilityId: number; breakNo: number } | { ok: false; error: string }> {
  const now = serverNow();
  const brk = getBreak(input.breakNo);
  if (!brk) return { ok: false, error: "הפסקה לא קיימת" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || Number.isNaN(Date.parse(input.date)) || !isSchoolDay(input.date)) return { ok: false, error: "הפסקות קיימות רק בימים א׳–ה׳" };
  if (breakEnded(input.date, brk, now)) return { ok: false, error: "ההפסקה הזאת כבר הסתיימה" };
  if (input.date > new Date(Date.parse(now.date) + MAX_DAYS_AHEAD * 864e5).toISOString().slice(0, 10)) return { ok: false, error: "אפשר לשמור מגרש עד חודשיים קדימה" };
  if (input.note.length > 120) return { ok: false, error: "ההערה ארוכה מדי" };
  const court = (await listBreakCourts()).find((c) => Number(c.id) === input.facilityId);
  if (!court) return { ok: false, error: "המגרש לא זמין לשימוש בהפסקות" };
  if (await dayIsBlocked(input.date, Number(court.id))) return { ok: false, error: "המגרש סגור בתאריך הזה" };
  return { ok: true, facilityId: Number(court.id), breakNo: brk.no };
}

const TAKEN = "המגרש כבר שמור בהפסקה הזאת. רעננו את הדף ובחרו חלון אחר.";

export async function reserveBreakCourt(teacherId: number, input: Slot): Promise<Result> {
  const teacher = await sql`select 1 from teachers where id = ${teacherId} and active`;
  if (!teacher.length) return { ok: false, error: "החשבון לא פעיל" };
  const slot = await checkSlot(input);
  if (!slot.ok) return slot;
  try {
    await sql`insert into break_reservations (facility_id, reservation_date, break_no, teacher_id, note)
      values (${slot.facilityId}, ${input.date}::date, ${slot.breakNo}, ${teacherId}, ${input.note.trim()})`;
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { ok: false, error: TAKEN };
    throw e;
  }
  return { ok: true };
}

// Who is acting: a teacher (own reservations only) or the admin (any reservation).
export type Actor = { teacherId: number } | { admin: true };

async function loadOwned(actor: Actor, id: number): Promise<{ error: string } | { date: string; breakNo: number }> {
  const rows = await sql`select id, teacher_id, reservation_date::text as date, break_no from break_reservations where id = ${id} and status = 'reserved'`;
  if (!rows.length) return { error: "ההזמנה לא נמצאה או שכבר בוטלה" };
  if (!("admin" in actor) && Number(rows[0].teacher_id) !== actor.teacherId) return { error: "אפשר לשנות רק הזמנות שלכם" };
  return { date: String(rows[0].date), breakNo: Number(rows[0].break_no) };
}

export async function updateBreakReservation(actor: Actor, id: number, input: Slot): Promise<Result> {
  const own = await loadOwned(actor, id);
  if ("error" in own) return { ok: false, error: own.error };
  const old = getBreak(own.breakNo);
  if (old && breakEnded(own.date, old, serverNow()) && !("admin" in actor)) return { ok: false, error: "אי אפשר לערוך הזמנה שההפסקה שלה כבר הסתיימה" };
  const slot = await checkSlot(input);
  if (!slot.ok) return slot;
  try {
    const guard = "admin" in actor ? null : actor.teacherId;
    const done = await sql`update break_reservations set facility_id = ${slot.facilityId}, reservation_date = ${input.date}::date,
      break_no = ${slot.breakNo}, note = ${input.note.trim()}
      where id = ${id} and status = 'reserved' and (${guard}::bigint is null or teacher_id = ${guard}::bigint) returning id`;
    if (!done.length) return { ok: false, error: "ההזמנה לא נמצאה או שכבר בוטלה" };
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { ok: false, error: TAKEN };
    throw e;
  }
  return { ok: true };
}

export async function cancelBreakReservation(actor: Actor, id: number): Promise<Result> {
  const own = await loadOwned(actor, id);
  if ("error" in own) return { ok: false, error: own.error };
  const guard = "admin" in actor ? null : actor.teacherId;
  await sql`update break_reservations set status = 'cancelled'
    where id = ${id} and status = 'reserved' and (${guard}::bigint is null or teacher_id = ${guard}::bigint)`;
  return { ok: true };
}

// Reservations from today onward (or from a week ago with includePast), for one teacher or for everyone when teacherId is omitted.
export async function upcomingBreakReservations(teacherId?: number, includePast = false): Promise<BreakReservation[]> {
  const rows = await sql`select r.id, r.facility_id, f.name as facility_name, r.reservation_date::text as date, r.break_no,
    r.teacher_id, coalesce(t.name, nullif(r.student_name, ''), '') as teacher_name, r.note, r.status, r.created_at
    from break_reservations r join facilities f on f.id = r.facility_id left join teachers t on t.id = r.teacher_id
    where r.reservation_date >= (case when ${includePast}::boolean then current_date - 7 else current_date end)
      and (${teacherId ?? null}::bigint is null or r.teacher_id = ${teacherId ?? null}::bigint)
    order by r.reservation_date, r.break_no, r.id`;
  return rows.map(toReservation);
}

export async function setBreakFree(facilityId: number, value: boolean) {
  await sql`update facilities set break_free = ${value} where id = ${facilityId} and type = 'court'`;
}

export { BREAKS };
