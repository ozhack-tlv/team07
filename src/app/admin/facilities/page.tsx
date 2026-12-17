import Link from "next/link";
import { Suspense } from "react";
import { ImageManager } from "@/components/ImageList";
import {
  CATEGORIES, CATEGORY_KEYS, FACILITY_TYPES, TYPE_KEYS, categoryOf, formatHour, isCategory, formatPrice, type Facility,
} from "@/lib/constants";
import { listFacilities } from "@/lib/data";
import { listAllMedia } from "@/lib/media";
import { AdminShell } from "../AdminShell";
import { deleteFacilityAction, saveFacilityAction } from "../actions";

export default function AdminFacilities({ searchParams }: PageProps<"/admin/facilities">) {
  return (
    <main>
      <Suspense fallback={<div className="mx-auto my-10 h-64 max-w-6xl animate-pulse rounded-2xl bg-navy/5" />}>
        <AdminShell current="/admin/facilities">{() => <List searchParams={searchParams} />}</AdminShell>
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
      <label className="text-xs font-semibold">מיקום
        <select name="location" defaultValue={f?.location ?? ""} className={input}>
          <option value="">לא רלוונטי</option><option value="indoor">מקורה</option><option value="outdoor">חיצוני</option>
        </select>
      </label>
      <label className="text-xs font-semibold">מחיר לשעה (₪, ריק = לא הוגדר)<input name="price_per_hour" type="number" min={0} defaultValue={f?.price_per_hour ?? ""} className={input} /></label>
      <label className="text-xs font-semibold">קיבולת (ריק = לא הוגדר)<input name="capacity" type="number" min={0} defaultValue={f?.capacity ?? ""} className={input} /></label>
      <label className="text-xs font-semibold">שעת פתיחה<input name="open_hour" type="number" min={0} max={23} defaultValue={f?.open_hour ?? 8} className={input} /></label>
      <label className="text-xs font-semibold">שעת סגירה<input name="close_hour" type="number" min={1} max={24} defaultValue={f?.close_hour ?? 22} className={input} /></label>
      <label className="text-xs font-semibold sm:col-span-2">פעילויות נתמכות (מופרד בפסיקים, ריק = אין בחירה)<input name="activities" defaultValue={f?.activities} placeholder="כדורסל,כדורגל" className={input} /></label>
      <label className="text-xs font-semibold sm:col-span-2">ציוד ושירותים (מופרד בפסיקים)<input name="equipment" defaultValue={f?.equipment} className={input} /></label>
      <label className="text-xs font-semibold sm:col-span-2 lg:col-span-4">תיאור<textarea name="description" rows={2} defaultValue={f?.description} className={input} /></label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-4">
        {f ? (
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={f.active} /> פעיל (מוצג ללקוחות)</label>
        ) : (
          <label className="flex items-center gap-2 text-sm font-semibold">כמה יחידות ליצור? <input name="units" type="number" min={1} max={60} defaultValue={1} className="w-20 rounded-lg bg-sand px-2 py-1 ring-1 ring-navy/10" /> <span className="font-normal text-navy/55">(בכמה מ-1: &quot;שם 1&quot;, &quot;שם 2&quot;... כל יחידה עם יומן משלה)</span></label>
        )}
        <button className="rounded-lg bg-brand px-5 py-2 text-sm font-bold text-white hover:bg-brand-dark">{f ? "שמירה" : "הוספה"}</button>
      </div>
    </form>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/facilities">["searchParams"] }) {
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k]) ?? "";
  const cat = isCategory(one("cat")) ? (one("cat") as keyof typeof CATEGORIES) : "";
  const q = one("q");
  const [all, media] = await Promise.all([
    listFacilities({ q, types: cat ? [...CATEGORIES[cat].types] : undefined }, true),
    listAllMedia("facility"),
  ]);
  const shown = all.slice(0, 80);
  return (
    <div className="space-y-6">
      <details className="rounded-2xl bg-white p-5 ring-1 ring-navy/10">
        <summary className="cursor-pointer text-lg font-extrabold">➕ הוספת מתקן חדש</summary>
        <div className="mt-4"><FacilityForm /></div>
      </details>

      <div className="flex flex-wrap items-center gap-2">
        {[["", "הכול"], ...CATEGORY_KEYS.filter((k) => k !== "equipment").map((k) => [k, CATEGORIES[k].label])].map(([k, l]) => (
          <Link key={k} href={{ pathname: "/admin/facilities", query: { ...(k ? { cat: k } : {}), ...(q ? { q } : {}) } }} className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${cat === k ? "bg-navy text-white ring-navy" : "bg-white ring-navy/15"}`}>{l}</Link>
        ))}
        <form className="ms-auto flex gap-2">
          {cat && <input type="hidden" name="cat" value={cat} />}
          <input name="q" defaultValue={q} placeholder="חיפוש שם" className="rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-navy/15" />
          <button className="rounded-lg bg-navy px-3 text-sm font-bold text-white">חיפוש</button>
        </form>
      </div>
      <p className="text-sm text-navy/55">{all.length} מתקנים{all.length > shown.length && ` (מוצגים ${shown.length} ראשונים, צמצמו בעזרת הסינון)`}. כל יחידה פיזית היא מתקן נפרד עם יומן הזמנות משלו.</p>

      {shown.map((f) => (
        <details key={f.id} className="rounded-2xl bg-white p-5 ring-1 ring-navy/10">
          <summary className="flex cursor-pointer flex-wrap items-center gap-3">
            <span className="text-2xl">{FACILITY_TYPES[f.type].emoji}</span>
            <span className="flex-1 font-bold">{f.name} {!f.active && <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-normal">מוסתר</span>}</span>
            <span className="text-xs text-navy/55">{CATEGORIES[categoryOf(f.type)].label}</span>
            <span className="text-sm text-navy/60">{f.price_per_hour != null ? `${formatPrice(f.price_per_hour)}/שעה` : "מחיר לא הוגדר"} · {formatHour(f.open_hour)}–{formatHour(f.close_hour)}</span>
            {media.get(Number(f.id))?.length ? <span title="יש תמונות">📷</span> : null}
          </summary>
          <div className="mt-4 space-y-5 border-t border-navy/10 pt-4">
            <FacilityForm f={f} />
            <ImageManager kind="facility" ownerId={f.id} images={media.get(Number(f.id)) ?? []} />
            <form action={deleteFacilityAction}>
              <input type="hidden" name="id" value={f.id} />
              <button className="text-sm font-semibold text-rose-600 underline" title="מוחק גם את כל ההזמנות והתמונות של המתקן. להסתרה בלבד, בטלו את ״פעיל״ ושמרו.">מחיקה מלאה של המתקן (כולל הזמנות)</button>
            </form>
          </div>
        </details>
      ))}
    </div>
  );
}
