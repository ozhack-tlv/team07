import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { BreakSchedule, BreakStatus } from "@/components/BreakInfo";
import { BREAKS, breakEnded, currentBreak, isSchoolDay } from "@/lib/breaks";
import { addDays, formatDate } from "@/lib/constants";
import { blockedFor, listBreakCourts, reservationsForDate, serverNow } from "@/lib/lending";
import { BreakGrid, type Cell } from "./BreakGrid";

export default function BreakCourtsPage({ searchParams }: PageProps<"/courts/breaks">) {
  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">🆓 שימוש חינם · רק בהפסקות</span>
      <h1 className="mt-3 text-4xl font-extrabold">מגרשים חינם בהפסקות</h1>
      <p className="mt-2 mb-6 max-w-2xl text-lg text-navy/70">
        בזמן ההפסקות המגרשים פתוחים לתלמידים ללא תשלום. שומרים מגרש להפסקה מסוימת כדי שלא ייווצרו חפיפות.
        להשכרה בתשלום מחוץ להפסקות, <Link href="/courts/rent" className="font-bold text-brand underline">עברו להשכרת מגרשים</Link>.
      </p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-navy/5" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/courts/breaks">["searchParams"] }) {
  await connection();
  const sp = await searchParams;
  const now = serverNow();
  const days: string[] = [];
  for (let d = now.date, n = 0; days.length < 7 && n < 20; d = addDays(d, 1), n++) if (isSchoolDay(d)) days.push(d);
  const wanted = Array.isArray(sp.date) ? sp.date[0] : sp.date;
  const date = wanted && days.includes(wanted) ? wanted : days[0];

  const [courts, reservations, blocked] = await Promise.all([listBreakCourts(), reservationsForDate(date), blockedFor(date)]);
  const cur = currentBreak(now);
  const cells: Record<string, Cell> = {};
  for (const c of courts) {
    for (const b of BREAKS) {
      const r = reservations.find((x) => Number(x.facility_id) === Number(c.id) && x.break_no === b.no);
      cells[`${c.id}-${b.no}`] = blocked.all || blocked.courts.includes(Number(c.id))
        ? { state: "closed" }
        : breakEnded(date, b, now)
          ? { state: "past" }
          : r
            ? { state: "reserved", who: r.student_name.split(" ")[0] }
            : { state: "free" };
    }
  }

  return (
    <div className="space-y-6">
      <BreakStatus now={now} />
      <div className="flex flex-wrap gap-2">
        {days.map((d) => (
          <Link key={d} href={`/courts/breaks?date=${d}`} className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 ${d === date ? "bg-emerald-600 text-white ring-emerald-600" : "bg-white ring-navy/15 hover:ring-emerald-500"}`}>
            {d === now.date ? "היום" : formatDate(d)}
          </Link>
        ))}
      </div>
      {courts.length === 0 ? (
        <p className="rounded-2xl bg-white py-10 text-center ring-1 ring-navy/10">אין כרגע מגרשים פתוחים לשימוש בהפסקות</p>
      ) : (
        <BreakGrid courts={courts.map((c) => ({ id: c.id, name: c.name, type: c.type }))} date={date} dateLabel={formatDate(date)} cells={cells} currentBreakNo={date === now.date ? (cur?.no ?? null) : null} />
      )}
      <div>
        <h2 className="mb-2 font-bold">שעות ההפסקות</h2>
        <BreakSchedule tone="emerald" activeNo={date === now.date ? cur?.no : null} />
      </div>
    </div>
  );
}
