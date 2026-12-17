import "server-only";
import { BREAKS, breakEnded, currentBreak } from "@/lib/breaks";
import { type FacilityType, addDays } from "@/lib/constants";
import { MAX_DAYS_AHEAD, blockedBetween, listBreakCourts, reservationsBetween, serverNow } from "@/lib/lending";

export type Cell = { state: "free" | "reserved" | "past" | "closed"; id?: number; who?: string; mine?: boolean; note?: string };
export type CourtOption = { id: number; name: string; type: FacilityType };

export type Week = {
  courts: CourtOption[];
  courtId: number | null;
  start: string;
  days: string[];
  cells: Record<string, Cell>;
  prevWeek: string | null;
  nextWeek: string | null;
  today: string;
  nowBreakNo: number | null;
};

const sundayOf = (date: string) => addDays(date, -new Date(`${date}T00:00:00Z`).getUTCDay());
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// Builds one week (Sunday–Thursday) of one court. Names are shown only when `viewer` is a signed-in teacher.
export async function loadWeek(sp: Record<string, string | string[] | undefined>, viewer: { teacherId: number } | null): Promise<Week> {
  const now = serverNow();
  // On Friday/Saturday the first useful week is the next one.
  const firstStart = sundayOf(new Date(`${now.date}T00:00:00Z`).getUTCDay() >= 5 ? addDays(now.date, 3) : now.date);
  const lastStart = sundayOf(addDays(now.date, MAX_DAYS_AHEAD));

  const wantedWeek = one(sp.week);
  const start = wantedWeek && /^\d{4}-\d{2}-\d{2}$/.test(wantedWeek) && sundayOf(wantedWeek) === wantedWeek && wantedWeek >= firstStart && wantedWeek <= lastStart ? wantedWeek : firstStart;
  const days = [0, 1, 2, 3, 4].map((i) => addDays(start, i));

  const courts = (await listBreakCourts()).map((c) => ({ id: Number(c.id), name: c.name, type: c.type }));
  const wantedCourt = Number(one(sp.court));
  const court = courts.find((c) => c.id === wantedCourt) ?? courts[0] ?? null;

  const cells: Record<string, Cell> = {};
  if (court) {
    const [reservations, blocked] = await Promise.all([reservationsBetween(days[0], days[4]), blockedBetween(days[0], days[4])]);
    for (const date of days) {
      for (const b of BREAKS) {
        const r = reservations.find((x) => x.facility_id === court.id && x.date === date && x.break_no === b.no);
        const closed = blocked.all.has(date) || blocked.byCourt.has(`${court.id}|${date}`);
        cells[`${date}|${b.no}`] = closed
          ? { state: "closed" }
          : r
            ? viewer
              ? { state: breakEnded(date, b, now) ? "past" : "reserved", id: r.id, who: r.teacher_name || "מורה", mine: r.teacher_id === viewer.teacherId, note: r.note }
              : { state: breakEnded(date, b, now) ? "past" : "reserved" }
            : breakEnded(date, b, now)
              ? { state: "past" }
              : { state: "free" };
      }
    }
  }

  const prev = addDays(start, -7), next = addDays(start, 7);
  return {
    courts,
    courtId: court?.id ?? null,
    start,
    days,
    cells,
    prevWeek: prev >= firstStart ? prev : null,
    nextWeek: next <= lastStart ? next : null,
    today: now.date,
    nowBreakNo: currentBreak(now)?.no ?? null,
  };
}
