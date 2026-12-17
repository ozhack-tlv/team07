import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BreakSchedule } from "@/components/BreakInfo";
import { addDays, formatDate } from "@/lib/constants";
import { upcomingBreakReservations } from "@/lib/lending";
import { getTeacher } from "@/lib/teachers";
import { loadWeek } from "@/lib/week-schedule";
import { teacherLogout } from "./actions";
import { MyReservations } from "./MyReservations";
import { ScheduleBoard } from "./ScheduleBoard";
import { TeacherLogin } from "./TeacherLogin";

export const metadata: Metadata = { title: "אזור מורים | OzSpace" };

export default function TeachersPage({ searchParams }: PageProps<"/teachers">) {
  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-navy/5" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const sundayOf = (date: string) => addDays(date, -new Date(`${date}T00:00:00Z`).getUTCDay());

async function Content({ searchParams }: { searchParams: PageProps<"/teachers">["searchParams"] }) {
  await connection();
  const teacher = await getTeacher();
  if (!teacher) return <TeacherLogin />;

  const sp = await searchParams;
  const [week, mine] = await Promise.all([loadWeek(sp, { teacherId: teacher.id }), upcomingBreakReservations(teacher.id)]);
  const items = mine.map((r) => ({
    id: r.id, facilityId: r.facility_id, courtName: r.facility_name, date: r.date, dateLabel: formatDate(r.date),
    weekStart: sundayOf(r.date), breakNo: r.break_no, note: r.note,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">🧑‍🏫 אזור מורים</span>
          <h1 className="mt-2 text-3xl font-extrabold">שלום, {teacher.name}</h1>
          <p className="text-navy/65">בחרו מגרש ושבוע, ולחצו על משבצת פנויה כדי לשמור אותה. אפשר לערוך או לבטל רק הזמנות שלכם.</p>
        </div>
        <form action={teacherLogout}><button className="rounded-xl px-4 py-2 text-sm font-semibold ring-1 ring-navy/20 hover:bg-navy/5">התנתקות</button></form>
      </div>

      <ScheduleBoard week={week} mode="teacher" basePath="/teachers" />

      <div className="grid gap-5 lg:grid-cols-2">
        <MyReservations items={items} />
        <section>
          <h2 className="mb-3 text-lg font-extrabold">שעות ההפסקות</h2>
          <BreakSchedule tone="emerald" activeNo={week.nowBreakNo} />
        </section>
      </div>
    </div>
  );
}
