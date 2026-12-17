import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { BreakStatus } from "@/components/BreakInfo";
import { serverNow } from "@/lib/lending";
import { loadWeek } from "@/lib/week-schedule";
import { ScheduleBoard } from "@/app/teachers/ScheduleBoard";

export default function BreakCourtsPage({ searchParams }: PageProps<"/courts/breaks">) {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">🏟️ מגרשים בהפסקות</span>
      <h1 className="mt-3 text-4xl font-extrabold">לוח המגרשים בהפסקות</h1>
      <p className="mt-2 mb-6 max-w-2xl text-lg text-navy/70">
        המורים שומרים מגרשים לשיעורים בזמן ההפסקות. כאן אפשר לראות איזה מגרש פנוי ומתי.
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
  const week = await loadWeek(await searchParams, null);
  return (
    <div className="space-y-6">
      <BreakStatus now={serverNow()} />
      <ScheduleBoard week={week} mode="public" basePath="/courts/breaks" />
      <p className="rounded-2xl bg-white p-4 text-sm ring-1 ring-navy/10">
        🧑‍🏫 מורה? <Link href="/teachers" className="font-bold text-emerald-700 underline">כניסה לאזור המורים</Link> לשמירת מגרש.
      </p>
    </div>
  );
}
