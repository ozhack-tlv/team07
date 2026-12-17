import { Suspense } from "react";
import Link from "next/link";
import { StatusBadge } from "@/components/Badges";
import { FACILITY_TYPES, STATUS, formatDate, formatPrice, priceOrTbd, formatRange, type BookingStatus } from "@/lib/constants";
import { allBookings, getStats } from "@/lib/data";
import { AdminShell } from "./AdminShell";
import { updateBookingStatus } from "./actions";

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main>
      <Suspense fallback={<div className="mx-auto my-10 h-64 max-w-6xl animate-pulse rounded-2xl bg-navy/5" />}>
        <AdminShell current="/admin">{() => <Dashboard searchParams={searchParams} />}</AdminShell>
      </Suspense>
    </main>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k]) ?? "";
  const filter = one("status");
  const error = one("error");
  const [stats, bookings] = await Promise.all([getStats(), allBookings(filter in STATUS ? filter : undefined)]);
  const max = Math.max(1, ...stats.byDay.map((d) => d.revenue));

  return (
    <div className="space-y-8">
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 font-medium text-rose-700">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="הכנסות מאושרות" value={formatPrice(stats.revenue)} icon="💰" tone="bg-emerald-50" />
        <Kpi label="הכנסות החודש" value={formatPrice(stats.monthRevenue)} icon="📈" tone="bg-sky-50" />
        <Kpi label="ממתינות לאישור" value={`${stats.counts.pending}`} sub={`שווי ${formatPrice(stats.pendingRevenue)}`} icon="⏳" tone="bg-amber-50" />
        <Kpi label="הזמנות מאושרות" value={`${stats.counts.approved}`} sub={`${stats.counts.rejected} נדחו · ${stats.counts.cancelled} בוטלו`} icon="✅" tone="bg-violet-50" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 ring-1 ring-navy/10">
          <h2 className="mb-4 font-bold">הכנסות ב-14 הימים האחרונים</h2>
          {stats.byDay.length === 0 ? <p className="text-sm text-navy/50">אין נתונים עדיין</p> : (
            <div className="flex h-36 items-end gap-2">
              {stats.byDay.map((d) => (
                <div key={d.date} className="flex flex-1 flex-col items-center gap-1" title={`${d.date}: ${formatPrice(d.revenue)}`}>
                  <div className="w-full rounded-t-md bg-brand" style={{ height: `${(d.revenue / max) * 100}%` }} />
                  <span className="text-[10px] text-navy/50">{d.date.slice(8)}/{d.date.slice(5, 7)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="rounded-2xl bg-white p-5 ring-1 ring-navy/10">
          <h2 className="mb-4 font-bold">המתקנים המובילים</h2>
          <ol className="space-y-2">
            {stats.topFacilities.map((t, i) => (
              <li key={t.name} className="flex items-center gap-3 text-sm">
                <span className="grid size-7 place-items-center rounded-full bg-navy/5 font-bold">{i + 1}</span>
                <span className="flex-1 font-semibold">{t.name}</span>
                <span className="text-navy/55">{t.bookings} הזמנות</span>
                <span className="font-bold">{formatPrice(t.revenue)}</span>
              </li>
            ))}
            {stats.topFacilities.length === 0 && <p className="text-sm text-navy/50">אין נתונים עדיין</p>}
          </ol>
        </section>
      </div>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-extrabold">בקשות והזמנות</h2>
          <div className="flex flex-wrap gap-2 text-sm">
            {[["", "הכול"], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => (
              <Link key={k} href={k ? `/admin?status=${k}` : "/admin"} className={`rounded-full px-3 py-1.5 font-semibold ring-1 ${filter === k ? "bg-navy text-white ring-navy" : "bg-white ring-navy/15"}`}>{l}</Link>
            ))}
          </div>
        </div>
        <ul className="space-y-3">
          {bookings.map((b) => (
            <li key={b.id} className="rounded-2xl bg-white p-5 ring-1 ring-navy/10">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-bold">{FACILITY_TYPES[b.facility_type].emoji} {b.facility_name} <span className="font-normal text-navy/50">#{b.id}</span></div>
                  <div className="text-sm text-navy/70">{formatDate(b.booking_date)} · {formatRange(b.start_hour, b.end_hour)} · {priceOrTbd(b.total_price)}</div>
                  <div className="mt-1 text-sm">👤 {b.customer_name} · <span dir="ltr">{b.phone}</span> · <span dir="ltr">{b.email}</span></div>
                  {b.activity && <div className="text-sm text-navy/60">⚽ פעילות: {b.activity}</div>}
                  {b.purpose && <div className="text-sm text-navy/60">🎯 {b.purpose}</div>}
                </div>
                <StatusBadge status={b.status as BookingStatus} />
              </div>
              {(b.status === "pending" || b.status === "approved") && (
                <form action={updateBookingStatus} className="mt-4 flex flex-wrap items-center gap-2 border-t border-navy/10 pt-4">
                  <input type="hidden" name="id" value={b.id} />
                  <input name="note" defaultValue={b.admin_note} placeholder="הודעה ללקוח (אופציונלי)" className="min-w-48 flex-1 rounded-lg bg-sand px-3 py-2 text-sm ring-1 ring-navy/10" />
                  {b.status === "pending" && <button name="status" value="approved" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">אישור</button>}
                  {b.status === "pending" && <button name="status" value="rejected" className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700">דחייה</button>}
                  {b.status === "approved" && <button name="status" value="cancelled" className="rounded-lg bg-slate-600 px-4 py-2 text-sm font-bold text-white hover:bg-slate-700">ביטול</button>}
                </form>
              )}
            </li>
          ))}
          {bookings.length === 0 && <p className="rounded-2xl bg-white py-10 text-center text-navy/55 ring-1 ring-navy/10">אין הזמנות להצגה</p>}
        </ul>
      </section>
    </div>
  );
}

function Kpi({ label, value, sub, icon, tone }: { label: string; value: string; sub?: string; icon: string; tone: string }) {
  return (
    <div className={`rounded-2xl p-5 ring-1 ring-navy/10 ${tone}`}>
      <div className="text-2xl">{icon}</div>
      <div className="mt-2 text-3xl font-extrabold">{value}</div>
      <div className="text-sm font-semibold text-navy/70">{label}</div>
      {sub && <div className="text-xs text-navy/50">{sub}</div>}
    </div>
  );
}
