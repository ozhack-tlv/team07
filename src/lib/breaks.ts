// School break schedule and shared validation. Pure functions: safe for server and client.
// The three breaks are FIXED time slots. Breaks exist only on school days (Sunday–Thursday).

export const BREAKS = [
  { no: 1, label: "הפסקה ראשונה", start: "09:50", end: "10:20", startMin: 9 * 60 + 50, endMin: 10 * 60 + 20 },
  { no: 2, label: "הפסקה שנייה", start: "11:50", end: "12:10", startMin: 11 * 60 + 50, endMin: 12 * 60 + 10 },
  { no: 3, label: "הפסקה שלישית", start: "13:30", end: "13:50", startMin: 13 * 60 + 30, endMin: 13 * 60 + 50 },
] as const;
export type Break = (typeof BREAKS)[number];

export const getBreak = (no: number) => BREAKS.find((b) => b.no === no) ?? null;

// School days: Sunday (0) to Thursday (4).
export function isSchoolDay(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() <= 4;
}

export type Now = { date: string; minutes: number };

export function realNowIL(): Now {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: (Number(parts.hour) % 24) * 60 + Number(parts.minute) };
}

export function currentBreak(now: Now): Break | null {
  if (!isSchoolDay(now.date)) return null;
  return BREAKS.find((b) => now.minutes >= b.startMin && now.minutes < b.endMin) ?? null;
}

function addDay(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

export function nextBreak(now: Now): { date: string; brk: Break } {
  if (isSchoolDay(now.date)) {
    const b = BREAKS.find((x) => x.startMin > now.minutes);
    if (b) return { date: now.date, brk: b };
  }
  let date = addDay(now.date);
  while (!isSchoolDay(date)) date = addDay(date);
  return { date, brk: BREAKS[0] };
}

// True when the break has already ended (for a given date, relative to now).
export function breakEnded(date: string, brk: Break, now: Now) {
  return date < now.date || (date === now.date && now.minutes >= brk.endMin);
}

// Does the whole hour [hour, hour+1) overlap one of the breaks on a school day?
export function hourOverlapsBreak(hour: number, date: string) {
  if (!isSchoolDay(date)) return false;
  return BREAKS.some((b) => hour * 60 < b.endMin && (hour + 1) * 60 > b.startMin);
}

// Israeli ID number: 9 digits with a check digit.
export function isValidIsraeliId(id: string) {
  if (!/^\d{5,9}$/.test(id)) return false;
  const s = id.padStart(9, "0");
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    const v = Number(s[i]) * (i % 2 === 0 ? 1 : 2);
    sum += v > 9 ? v - 9 : v;
  }
  return sum % 10 === 0;
}
