import { connection } from "next/server";
import { Suspense } from "react";
import { BreakStatus } from "@/components/BreakInfo";
import { currentBreak } from "@/lib/breaks";
import { listEquipment, serverNow } from "@/lib/lending";
import { EquipmentPicker } from "./EquipmentPicker";

export default function EquipmentPage() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-6">
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">🎒 השאלת ציוד · חינם · לתלמידים</span>
        <h1 className="mt-3 text-4xl font-extrabold">השאלת ציוד ספורט</h1>
        <p className="mt-2 max-w-2xl text-lg text-navy/70">
          שואלים ציוד לזמן ההפסקה בלבד, ומחזירים בסוף ההפסקה. זו השאלה, לא קנייה ולא תשלום. נדרש מספר תעודת זהות לזיהוי.
        </p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-navy/5" />}>
        <Content />
      </Suspense>
    </main>
  );
}

async function Content() {
  await connection();
  const now = serverNow();
  const [items] = await Promise.all([listEquipment()]);
  const cur = currentBreak(now);
  return (
    <div className="space-y-6">
      <BreakStatus now={now} />
      <EquipmentPicker items={items} canBorrow={Boolean(cur)} dueTime={cur?.end ?? null} />
    </div>
  );
}
