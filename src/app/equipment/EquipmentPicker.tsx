"use client";

import { useActionState, useState } from "react";
import { type BorrowState, borrowAction } from "@/app/lending-actions";
import { SubmitButton, keepFormOnSubmit } from "@/components/ui";
import type { EquipmentItem } from "@/lib/lending";

const field = "w-full rounded-xl bg-sand px-4 py-3 ring-1 ring-navy/10 focus:ring-2 focus:ring-amber-500 focus:outline-none";

export function EquipmentPicker({ items, canBorrow, dueTime }: { items: EquipmentItem[]; canBorrow: boolean; dueTime: string | null }) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [state, action, busy] = useActionState<BorrowState, FormData>(async (p, fd) => {
    const r = await borrowAction(p, fd);
    if (r?.success) setSelected(new Set());
    return r;
  }, null);
  const toggle = (id: number) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const groups = new Map<string, EquipmentItem[]>();
  for (const i of items) groups.set(i.category, [...(groups.get(i.category) ?? []), i]);
  const free = items.filter((i) => !i.borrowed).length;

  if (state?.success) {
    return (
      <div className="pop rounded-2xl bg-amber-50 p-6 ring-1 ring-amber-200">
        <p className="text-2xl font-extrabold text-amber-900">✅ ההשאלה נרשמה!</p>
        <ul className="my-3 list-inside list-disc text-amber-900">{state.success.items.map((n) => <li key={n}>{n}</li>)}</ul>
        <p className="font-semibold text-amber-900">⏰ יש להחזיר עד {state.success.dueTime} (סוף ההפסקה) לאחראי הציוד.</p>
        <p className="mt-1 text-sm text-amber-900/70">הציוד נרשם על שמכם ועל מספר הזהות שהזנתם.</p>
        <button onClick={() => location.reload()} className="mt-4 rounded-xl bg-amber-500 px-5 py-2.5 font-bold text-white hover:bg-amber-600">השאלה נוספת</button>
      </div>
    );
  }

  return (
    <form onSubmit={keepFormOnSubmit(action)} className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-5">
        <p className="text-sm text-navy/60">{free} מתוך {items.length} פריטים פנויים. בחרו עד 4 פריטים.</p>
        {[...groups.entries()].map(([cat, list]) => (
          <section key={cat}>
            <h2 className="mb-2 font-bold">{cat}</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {list.map((i) => {
                const on = selected.has(i.id);
                return (
                  <label key={i.id} className={`flex items-center gap-3 rounded-xl px-4 py-3 ring-1 transition ${
                    i.borrowed ? "bg-navy/5 text-navy/40 ring-navy/10" : on ? "cursor-pointer bg-amber-100 ring-2 ring-amber-500" : "cursor-pointer bg-white ring-navy/15 hover:ring-amber-400"
                  }`}>
                    <input type="checkbox" name="item" value={i.id} checked={on} disabled={i.borrowed || !canBorrow} onChange={() => toggle(i.id)} className="size-5 accent-amber-500" />
                    <span className="flex-1 font-semibold">{i.name}</span>
                    {i.borrowed ? <span className="rounded-full bg-navy/10 px-2 py-0.5 text-xs">מושאל</span> : <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">פנוי</span>}
                  </label>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <aside className="h-fit space-y-3 rounded-3xl bg-white p-5 shadow-xl ring-1 ring-navy/10 lg:sticky lg:top-20">
        <h2 className="text-xl font-extrabold">פרטי המשאיל</h2>
        {!canBorrow && <p className="rounded-xl bg-navy/5 p-3 text-sm font-medium">ההשאלה נפתחת רק בזמן הפסקה. אפשר לעיין בציוד כבר עכשיו.</p>}
        <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          נבחרו <b>{selected.size}</b> פריטים{dueTime && <> · החזרה עד <b>{dueTime}</b></>}
        </div>
        <input name="name" required placeholder="שם מלא" autoComplete="name" disabled={!canBorrow} className={field} />
        <input name="idNumber" required inputMode="numeric" maxLength={9} placeholder="מספר תעודת זהות (הפיקדון)" disabled={!canBorrow} className={field} dir="ltr" />
        <input name="className" placeholder="כיתה (למשל י״א 2)" disabled={!canBorrow} className={field} />
        {state?.error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{state.error}</p>}
        <SubmitButton className={`w-full !bg-amber-500 hover:!bg-amber-600 ${!canBorrow || selected.size === 0 ? "pointer-events-none opacity-50" : ""}`} pendingText="רושם..." busy={busy}>
          שאילת הציוד שנבחר
        </SubmitButton>
        <p className="text-xs text-navy/55">מספר הזהות נשמר ברישום ההשאלות ונראה להנהלה בלבד. יש להחזיר את הציוד בסוף ההפסקה.</p>
      </aside>
    </form>
  );
}
