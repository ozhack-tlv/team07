import { Suspense } from "react";
import { formatDate, todayIL } from "@/lib/constants";
import { listBlocks, listFacilities } from "@/lib/data";
import { AdminShell } from "../AdminShell";
import { addBlockAction, removeBlockAction } from "../actions";

export default function AdminBlocks() {
  return (
    <main>
      <Suspense fallback={<div className="mx-auto my-10 h-64 max-w-6xl animate-pulse rounded-2xl bg-navy/5" />}>
        <AdminShell current="/admin/blocks">{Content}</AdminShell>
      </Suspense>
    </main>
  );
}

async function Content() {
  const [blocks, facilities] = await Promise.all([listBlocks(), listFacilities({}, true)]);
  const input = "rounded-lg bg-sand px-3 py-2 text-sm ring-1 ring-navy/10";
  return (
    <div className="space-y-6">
      <form action={addBlockAction} className="flex flex-wrap items-end gap-3 rounded-2xl bg-white p-5 ring-1 ring-navy/10">
        <label className="text-xs font-semibold">תאריך<br /><input type="date" name="date" required min={todayIL()} className={input} /></label>
        <label className="text-xs font-semibold">מתקן<br />
          <select name="facility_id" className={input}>
            <option value="">כל המתקנים</option>
            {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </label>
        <label className="min-w-48 flex-1 text-xs font-semibold">סיבה<br /><input name="reason" placeholder="למשל: טקס, תחזוקה" className={`${input} w-full`} /></label>
        <button className="rounded-lg bg-navy px-5 py-2 text-sm font-bold text-white">חסימה</button>
      </form>
      <ul className="space-y-2">
        {blocks.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white px-5 py-3 ring-1 ring-navy/10">
            <span className="font-bold">{formatDate(b.date)}</span>
            <span className="rounded-full bg-navy/5 px-3 py-0.5 text-sm">{b.facility_name ?? "כל המתקנים"}</span>
            <span className="flex-1 text-sm text-navy/60">{b.reason}</span>
            <form action={removeBlockAction}><input type="hidden" name="id" value={b.id} /><button className="text-sm font-semibold text-rose-600 underline">הסרה</button></form>
          </li>
        ))}
        {blocks.length === 0 && <p className="rounded-2xl bg-white py-10 text-center text-navy/55 ring-1 ring-navy/10">אין תאריכים חסומים</p>}
      </ul>
    </div>
  );
}
