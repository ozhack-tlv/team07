import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { BREAKS } from "@/lib/breaks";
import { FacilityCard } from "@/components/Facility";
import { availabilityToday, listFacilities } from "@/lib/data";

export default function RentCourtsPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800">💳 השכרה בתשלום · מחוץ להפסקות · לגורמים חיצוניים</span>
      <h1 className="mt-3 text-4xl font-extrabold">השכרת מגרשים</h1>
      <p className="mt-2 mb-2 max-w-2xl text-lg text-navy/70">
        בחרו מגרש, תאריך ושעות פנויות ושלחו בקשת הזמנה. ההזמנה כפופה לאישור הנהלת בית הספר, והמחיר מחושב לפי משך ההשכרה.
      </p>
      <p className="mb-8 max-w-2xl rounded-xl bg-navy/5 p-3 text-sm text-navy/70">
        ⚠️ בימים א׳–ה׳ אי אפשר לשכור בשעות ההפסקות ({BREAKS.map((b) => `${b.start}–${b.end}`).join(", ")}): אז המגרשים פתוחים חינם לתלמידים.{" "}
        <Link href="/courts/breaks" className="font-bold text-emerald-700 underline">לשימוש חינם בהפסקות</Link>
      </p>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-navy/5" />}>
        <Courts />
      </Suspense>
    </main>
  );
}

async function Courts() {
  await connection();
  const courts = await listFacilities({ type: "court" });
  const status = await availabilityToday(courts);
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {courts.map((f, i) => <FacilityCard key={f.id} f={f} index={i} status={status.get(Number(f.id))} />)}
    </div>
  );
}
