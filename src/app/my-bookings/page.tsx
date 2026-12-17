import Link from "next/link";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { StatusBadge } from "@/components/Badges";
import { SubmitButton } from "@/components/ui";
import { FACILITY_TYPES, facilityHref, formatDate, priceOrTbd, formatRange, todayIL } from "@/lib/constants";
import { bookingsByEmail } from "@/lib/data";
import { cancelMyBooking, lookupBookings, signOutCustomer } from "../actions";

export default function MyBookings({ searchParams }: PageProps<"/my-bookings">) {
  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <h1 className="mb-6 text-3xl font-extrabold">ההזמנות שלי</h1>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-navy/5" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/my-bookings">["searchParams"] }) {
  await connection();
  const email = (await cookies()).get("oz_email")?.value;
  const sp = await searchParams;
  const justCreated = Number(Array.isArray(sp.new) ? sp.new[0] : sp.new) || null;

  if (!email) {
    return (
      <form action={lookupBookings} className="max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-navy/10">
        <p className="text-navy/70">הזינו את כתובת האימייל שבה הזמנתם כדי לראות ולנהל את ההזמנות.</p>
        <input name="email" type="email" required placeholder="name@example.com" className="w-full rounded-xl bg-sand px-4 py-3 ring-1 ring-navy/10 focus:ring-2 focus:ring-brand focus:outline-none" />
        <SubmitButton className="w-full">הצגת ההזמנות</SubmitButton>
      </form>
    );
  }

  const bookings = await bookingsByEmail(email);
  const today = todayIL();
  return (
    <>
      {justCreated && (
        <div className="pop mb-6 rounded-2xl bg-emerald-50 p-5 ring-1 ring-emerald-200">
          <p className="text-lg font-extrabold text-emerald-800">🎉 הבקשה נשלחה בהצלחה!</p>
          <p className="text-emerald-800/80">הבקשה ממתינה לאישור הנהלת בית הספר. מספר הזמנה #{justCreated}.</p>
        </div>
      )}
      <div className="mb-5 flex items-center justify-between text-sm text-navy/65">
        <span dir="ltr">{email}</span>
        <form action={signOutCustomer}><button className="underline hover:text-navy">החלפת משתמש</button></form>
      </div>
      {bookings.length === 0 ? (
        <div className="rounded-2xl bg-white py-14 text-center ring-1 ring-navy/10">
          <p className="text-5xl">📅</p>
          <p className="mt-3 font-bold">עדיין אין הזמנות</p>
          <Link href="/#facilities" className="mt-4 inline-block rounded-xl bg-brand px-5 py-2.5 font-bold text-white">לבחירת מתקן</Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {bookings.map((b) => (
            <li key={b.id} className={`flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ${b.id === justCreated ? "ring-2 ring-brand" : "ring-navy/10"}`}>
              <div className="text-4xl">{FACILITY_TYPES[b.facility_type].emoji}</div>
              <div className="min-w-48 flex-1">
                <Link href={facilityHref(b.facility_id, b.facility_type)} className="text-lg font-bold hover:text-brand">{b.facility_name}</Link>
                <div className="text-sm text-navy/65">{formatDate(b.booking_date)} · {formatRange(b.start_hour, b.end_hour)}</div>
                {b.activity && <div className="text-sm text-navy/55">פעילות: {b.activity}</div>}
                {b.purpose && <div className="text-sm text-navy/55">{b.purpose}</div>}
                {b.admin_note && <div className="mt-1 text-sm text-navy/70">💬 הודעת ההנהלה: {b.admin_note}</div>}
              </div>
              <div className="text-end">
                <div className="mb-1 text-lg font-extrabold">{priceOrTbd(b.total_price)}</div>
                <StatusBadge status={b.status} />
              </div>
              {(b.status === "pending" || b.status === "approved") && b.booking_date >= today && (
                <form action={cancelMyBooking}>
                  <input type="hidden" name="id" value={b.id} />
                  <button className="rounded-lg px-3 py-2 text-sm font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50">ביטול הזמנה</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
