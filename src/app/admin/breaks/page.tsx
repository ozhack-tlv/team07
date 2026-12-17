import { Suspense } from "react";
import { getBreak } from "@/lib/breaks";
import { FACILITY_TYPES, formatDate } from "@/lib/constants";
import { listBreakCourts, upcomingBreakReservations } from "@/lib/lending";
import { AdminShell } from "../AdminShell";
import { cancelReservationAction, toggleBreakFreeAction } from "../lending-actions";

export default function AdminBreaks() {
  return (
    <main>
      <Suspense fallback={<div className="mx-auto my-10 h-64 max-w-6xl animate-pulse rounded-2xl bg-navy/5" />}>
        <AdminShell current="/admin/breaks">{Content}</AdminShell>
      </Suspense>
    </main>
  );
}

async function Content() {
  const [courts, reservations] = await Promise.all([listBreakCourts(true), upcomingBreakReservations()]);
  return (
    <div className="space-y-10">
      <section>
        <h2 className="mb-1 text-2xl font-extrabold">🆓 זמינות מגרשים בהפסקות</h2>
        <p className="mb-4 text-sm text-navy/60">מגרש שכבוי לא יוצג לתלמידים לשמירה בהפסקות. לסגירת תאריך מסוים, השתמשו בלשונית ״חסימת תאריכים״.</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {courts.map((c) => (
            <li key={c.id} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-navy/10">
              <span className="text-2xl">{FACILITY_TYPES[c.type].emoji}</span>
              <span className="flex-1 font-bold">{c.name}</span>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${c.break_free ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{c.break_free ? "פתוח בהפסקות" : "סגור בהפסקות"}</span>
              <form action={toggleBreakFreeAction}>
                <input type="hidden" name="id" value={c.id} /><input type="hidden" name="value" value={String(!c.break_free)} />
                <button className="rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 ring-navy/20 hover:bg-navy/5">{c.break_free ? "סגירה" : "פתיחה"}</button>
              </form>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-4 text-2xl font-extrabold">📋 שמירות מגרשים בהפסקות</h2>
        <ul className="space-y-2">
          {reservations.map((r) => {
            const b = getBreak(r.break_no);
            return (
              <li key={r.id} className={`flex flex-wrap items-center gap-3 rounded-xl bg-white px-5 py-3 ring-1 ring-navy/10 ${r.status === "cancelled" ? "opacity-50" : ""}`}>
                <span className="font-bold">{r.facility_name}</span>
                <span className="text-sm">{formatDate(r.date)} · {b?.label} <span dir="ltr">({b?.start}–{b?.end})</span></span>
                <span className="flex-1 text-sm text-navy/65">{r.student_name} {r.class_name && `· ${r.class_name}`}</span>
                {r.status === "reserved" ? (
                  <form action={cancelReservationAction}><input type="hidden" name="id" value={r.id} /><button className="text-sm font-semibold text-rose-600 underline">ביטול</button></form>
                ) : <span className="text-xs">בוטל</span>}
              </li>
            );
          })}
          {reservations.length === 0 && <p className="rounded-2xl bg-white py-8 text-center text-navy/55 ring-1 ring-navy/10">אין שמירות</p>}
        </ul>
      </section>
    </div>
  );
}
