import { Suspense } from "react";
import { FACILITY_TYPES, TYPE_KEYS, formatHour, formatPrice, type Facility } from "@/lib/constants";
import { listFacilities } from "@/lib/data";
import { AdminShell } from "../AdminShell";
import { deleteFacilityAction, saveFacilityAction } from "../actions";

export default function AdminFacilities() {
  return (
    <main>
      <Suspense fallback={<div className="mx-auto my-10 h-64 max-w-6xl animate-pulse rounded-2xl bg-navy/5" />}>
        <AdminShell current="/admin/facilities">{List}</AdminShell>
      </Suspense>
    </main>
  );
}

const input = "w-full rounded-lg bg-sand px-3 py-2 text-sm ring-1 ring-navy/10 focus:ring-2 focus:ring-brand focus:outline-none";

function FacilityForm({ f }: { f?: Facility }) {
  return (
    <form action={saveFacilityAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {f && <input type="hidden" name="id" value={f.id} />}
      <label className="text-xs font-semibold lg:col-span-2">שם<input name="name" required defaultValue={f?.name} className={input} /></label>
      <label className="text-xs font-semibold">סוג
        <select name="type" defaultValue={f?.type ?? "classroom"} className={input}>
          {TYPE_KEYS.map((k) => <option key={k} value={k}>{FACILITY_TYPES[k].label}</option>)}
        </select>
      </label>
      <label className="text-xs font-semibold">מחיר לשעה (₪)<input name="price_per_hour" type="number" min={0} required defaultValue={f?.price_per_hour ?? 100} className={input} /></label>
      <label className="text-xs font-semibold">קיבולת<input name="capacity" type="number" min={0} defaultValue={f?.capacity ?? 0} className={input} /></label>
      <label className="text-xs font-semibold">שעת פתיחה<input name="open_hour" type="number" min={0} max={23} defaultValue={f?.open_hour ?? 8} className={input} /></label>
      <label className="text-xs font-semibold">שעת סגירה<input name="close_hour" type="number" min={1} max={24} defaultValue={f?.close_hour ?? 22} className={input} /></label>
      <label className="text-xs font-semibold">ציוד (מופרד בפסיקים)<input name="equipment" defaultValue={f?.equipment} className={input} /></label>
      <label className="text-xs font-semibold sm:col-span-2 lg:col-span-4">תיאור<textarea name="description" rows={2} defaultValue={f?.description} className={input} /></label>
      <div className="flex items-center gap-4 sm:col-span-2 lg:col-span-4">
        {f && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={f.active} /> פעיל (מוצג ללקוחות)</label>}
        <button className="rounded-lg bg-brand px-5 py-2 text-sm font-bold text-white hover:bg-brand-dark">{f ? "שמירה" : "הוספת מתקן"}</button>
      </div>
    </form>
  );
}

async function List() {
  const facilities = await listFacilities({}, true);
  return (
    <div className="space-y-6">
      <details className="rounded-2xl bg-white p-5 ring-1 ring-navy/10">
        <summary className="cursor-pointer text-lg font-extrabold">➕ הוספת מתקן חדש</summary>
        <div className="mt-4"><FacilityForm /></div>
      </details>
      {facilities.map((f) => (
        <details key={f.id} className="rounded-2xl bg-white p-5 ring-1 ring-navy/10">
          <summary className="flex cursor-pointer flex-wrap items-center gap-3">
            <span className="text-2xl">{FACILITY_TYPES[f.type].emoji}</span>
            <span className="flex-1 font-bold">{f.name} {!f.active && <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-normal">מוסתר</span>}</span>
            <span className="text-sm text-navy/60">{formatPrice(f.price_per_hour)}/שעה · {formatHour(f.open_hour)}–{formatHour(f.close_hour)}</span>
          </summary>
          <div className="mt-4 space-y-4 border-t border-navy/10 pt-4">
            <FacilityForm f={f} />
            <form action={deleteFacilityAction}>
              <input type="hidden" name="id" value={f.id} />
              <button className="text-sm font-semibold text-rose-600 underline" title="מוחק גם את כל ההזמנות של המתקן">מחיקת המתקן וההזמנות שלו</button>
            </form>
          </div>
        </details>
      ))}
    </div>
  );
}
