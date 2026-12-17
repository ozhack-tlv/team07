import { Suspense } from "react";
import { activeLoans, listEquipment, loanHistory, type Loan } from "@/lib/lending";
import { AdminShell } from "../AdminShell";
import { ImageManager } from "@/components/ImageList";
import { listAllMedia } from "@/lib/media";
import { addItemAction, returnBatchAction, returnLoanAction, setQuantityAction, toggleItemAction } from "../lending-actions";

const dt = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
const tm = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit" });

export default function AdminEquipment() {
  return (
    <main>
      <Suspense fallback={<div className="mx-auto my-10 h-64 max-w-6xl animate-pulse rounded-2xl bg-navy/5" />}>
        <AdminShell current="/admin/equipment">{Content}</AdminShell>
      </Suspense>
    </main>
  );
}

function groupByBatch(loans: Loan[]) {
  const m = new Map<string, Loan[]>();
  for (const l of loans) m.set(l.batch, [...(m.get(l.batch) ?? []), l]);
  return [...m.values()];
}

async function Content() {
  const [active, history, items, media] = await Promise.all([activeLoans(), loanHistory(60), listEquipment(true), listAllMedia("equipment")]);
  const overdue = active.filter((l) => l.overdue).length;
  const input = "rounded-lg bg-sand px-3 py-2 text-sm ring-1 ring-navy/10";
  return (
    <div className="space-y-10">
      <section>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-extrabold">🎒 ציוד מושאל כרגע</h2>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-800">{active.length} פריטים</span>
          {overdue > 0 && <span className="rounded-full bg-rose-100 px-3 py-1 text-sm font-bold text-rose-700">⚠️ {overdue} באיחור</span>}
        </div>
        <ul className="space-y-3">
          {groupByBatch(active).map((g) => (
            <li key={g[0].batch} className={`rounded-2xl bg-white p-5 ring-1 ${g.some((l) => l.overdue) ? "ring-2 ring-rose-300" : "ring-navy/10"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-bold">{g[0].student_name} {g[0].class_name && <span className="font-normal text-navy/55">· {g[0].class_name}</span>}</div>
                  <div className="text-sm">ת״ז: <span dir="ltr" className="font-mono font-bold">{g[0].student_id}</span></div>
                  <div className="text-sm text-navy/60">נשאל {dt.format(new Date(g[0].borrowed_at))} · הפסקה {g[0].break_no} · יש להחזיר עד {tm.format(new Date(g[0].due_at))}{g[0].overdue && <b className="text-rose-600"> · באיחור!</b>}</div>
                </div>
                {g.length > 1 && (
                  <form action={returnBatchAction}><input type="hidden" name="batch" value={g[0].batch} /><button className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">החזרת הכול</button></form>
                )}
              </div>
              <ul className="mt-3 flex flex-wrap gap-2">
                {g.map((l) => (
                  <li key={l.id} className="flex items-center gap-2 rounded-xl bg-amber-50 py-1.5 ps-3 pe-1.5 text-sm ring-1 ring-amber-200">
                    {l.item_name}{l.quantity > 1 && <span className="text-navy/50"> #{l.unit_no}</span>}
                    <form action={returnLoanAction}><input type="hidden" name="id" value={l.id} /><button className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700">סימון כהוחזר</button></form>
                  </li>
                ))}
              </ul>
            </li>
          ))}
          {active.length === 0 && <p className="rounded-2xl bg-white py-8 text-center text-navy/55 ring-1 ring-navy/10">כל הציוד הוחזר ✅</p>}
        </ul>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-extrabold">📜 היסטוריית השאלות</h2>
        <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-navy/10">
          <table className="w-full min-w-[40rem] text-start text-sm">
            <thead><tr className="border-b border-navy/10 bg-sand text-start"><th className="p-3 text-start">פריט</th><th className="p-3 text-start">תלמיד/ה</th><th className="p-3 text-start">ת״ז</th><th className="p-3 text-start">נשאל</th><th className="p-3 text-start">הוחזר</th></tr></thead>
            <tbody>
              {history.map((l) => (
                <tr key={l.id} className="border-b border-navy/5 last:border-0">
                  <td className="p-3 font-semibold">{l.item_name}{l.quantity > 1 && <span className="font-normal text-navy/50"> #{l.unit_no}</span>}</td>
                  <td className="p-3">{l.student_name} <span className="text-navy/50">{l.class_name}</span></td>
                  <td className="p-3 font-mono" dir="ltr">{l.student_id}</td>
                  <td className="p-3">{dt.format(new Date(l.borrowed_at))}</td>
                  <td className="p-3">{l.returned_at && dt.format(new Date(l.returned_at))}</td>
                </tr>
              ))}
              {history.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-navy/50">אין היסטוריה עדיין</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-extrabold">🧰 מלאי הציוד</h2>
        <form action={addItemAction} className="mb-4 flex flex-wrap gap-2 rounded-2xl bg-white p-4 ring-1 ring-navy/10">
          <input name="name" required placeholder="שם פריט (למשל: מחבטי פריסבי)" className={`${input} min-w-48 flex-1`} />
          <input name="category" placeholder="קטגוריה" className={input} />
          <input name="quantity" type="number" min={0} defaultValue={0} aria-label="כמות" className={`${input} w-24`} />
          <button className="rounded-lg bg-amber-500 px-5 py-2 text-sm font-bold text-white hover:bg-amber-600">הוספת פריט</button>
        </form>
        <ul className="space-y-3">
          {items.map((i) => (
            <li key={i.id} className="rounded-xl bg-white p-4 ring-1 ring-navy/10">
              <div className="flex flex-wrap items-center gap-3">
                <span className={`flex-1 font-bold ${i.active ? "" : "text-navy/40 line-through"}`}>{i.name} <span className="text-sm font-normal text-navy/50">· {i.category}</span></span>
                <span className="text-sm">מושאלים <b>{i.borrowed}</b> · פנויים <b>{i.available}</b> מתוך <b>{i.quantity}</b></span>
                <form action={setQuantityAction} className="flex items-center gap-1">
                  <input type="hidden" name="id" value={i.id} />
                  <label className="text-xs">כמות כוללת <input name="quantity" type="number" min={0} defaultValue={i.quantity} className={`${input} w-20`} /></label>
                  <button className="rounded-lg bg-navy px-3 py-2 text-xs font-bold text-white">עדכון</button>
                </form>
                <form action={toggleItemAction}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="active" value={String(!i.active)} /><button className="text-xs text-navy/60 underline">{i.active ? "הסתרה" : "החזרה"}</button></form>
              </div>
              <details className="mt-2"><summary className="cursor-pointer text-sm font-semibold text-brand">📷 תמונות {media.get(Number(i.id))?.length ? `(${media.get(Number(i.id))!.length})` : ""}</summary><div className="mt-3"><ImageManager kind="equipment" ownerId={i.id} images={media.get(Number(i.id)) ?? []} /></div></details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
