"use client";

import { useActionState, useState } from "react";
import { type BorrowState, borrowAction } from "@/app/lending-actions";
import { SubmitButton, keepFormOnSubmit } from "@/components/ui";
import type { EquipmentItem } from "@/lib/lending";

const field = "w-full rounded-xl bg-sand px-4 py-3 ring-1 ring-navy/10 focus:ring-2 focus:ring-amber-500 focus:outline-none";
const MAX_TOTAL = 6;

export function EquipmentPicker({ items, canBorrow, dueTime }: { items: EquipmentItem[]; canBorrow: boolean; dueTime: string | null }) {
  const [qty, setQty] = useState<Record<number, number>>({});
  const [state, action, busy] = useActionState<BorrowState, FormData>(async (p, fd) => {
    const r = await borrowAction(p, fd);
    if (r?.success) setQty({});
    return r;
  }, null);
  const total = Object.values(qty).reduce((a, b) => a + b, 0);
  const change = (it: EquipmentItem, d: number) =>
    setQty((q) => {
      const next = Math.max(0, Math.min(it.available, (q[Number(it.id)] ?? 0) + d));
      if (d > 0 && total >= MAX_TOTAL) return q;
      return { ...q, [Number(it.id)]: next };
    });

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
      <div className="space-y-3">
        <p className="text-sm text-navy/60">בחרו כמות מכל פריט (עד {MAX_TOTAL} יחידות בסך הכול).</p>
        {items.map((i) => {
          const q = qty[Number(i.id)] ?? 0;
          const unconfigured = i.quantity === 0;
          return (
            <div key={i.id} className={`flex items-center gap-4 rounded-2xl px-4 py-3 ring-1 ${q > 0 ? "bg-amber-100 ring-2 ring-amber-500" : "bg-white ring-navy/15"}`}>
              {i.image_id ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/media/${i.image_id}`} alt={i.image_alt || i.name} className="size-14 rounded-xl object-cover" />
              ) : (
                <div className="grid size-14 place-items-center rounded-xl bg-amber-100 text-2xl" aria-hidden>🎒</div>
              )}
              <div className="flex-1">
                <div className="font-bold">{i.name}</div>
                <div className="text-xs text-navy/60">
                  {unconfigured ? "הכמות טרם הוגדרה על ידי ההנהלה" : `${i.available} מתוך ${i.quantity} פנויים`}
                </div>
              </div>
              {unconfigured || i.available === 0 ? (
                <span className="rounded-full bg-navy/10 px-3 py-1 text-xs font-semibold">{unconfigured ? "לא זמין" : "הכול מושאל"}</span>
              ) : (
                <div className="flex items-center gap-2" role="group" aria-label={`כמות ${i.name}`}>
                  <button type="button" disabled={!canBorrow || q === 0} onClick={() => change(i, -1)} className="size-9 rounded-lg bg-white text-lg font-bold ring-1 ring-navy/20 disabled:opacity-30" aria-label="פחות">−</button>
                  <span className="w-6 text-center text-lg font-extrabold">{q}</span>
                  <button type="button" disabled={!canBorrow || q >= i.available || total >= MAX_TOTAL} onClick={() => change(i, 1)} className="size-9 rounded-lg bg-amber-500 text-lg font-bold text-white disabled:opacity-30" aria-label="עוד">+</button>
                </div>
              )}
              {q > 0 && <input type="hidden" name="item" value={`${i.id}:${q}`} />}
            </div>
          );
        })}
      </div>

      <aside className="h-fit space-y-3 rounded-3xl bg-white p-5 shadow-xl ring-1 ring-navy/10 lg:sticky lg:top-20">
        <h2 className="text-xl font-extrabold">פרטי המשאיל</h2>
        {!canBorrow && <p className="rounded-xl bg-navy/5 p-3 text-sm font-medium">ההשאלה נפתחת רק בזמן הפסקה. אפשר לעיין בציוד כבר עכשיו.</p>}
        <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          נבחרו <b>{total}</b> יחידות{dueTime && <> · החזרה עד <b>{dueTime}</b></>}
        </div>
        <input name="name" required placeholder="שם מלא" autoComplete="name" disabled={!canBorrow} className={field} />
        <input name="idNumber" required inputMode="numeric" maxLength={9} placeholder="מספר תעודת זהות (הפיקדון)" disabled={!canBorrow} className={field} dir="ltr" />
        <input name="className" placeholder="כיתה (למשל י״א 2)" disabled={!canBorrow} className={field} />
        {state?.error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{state.error}</p>}
        <SubmitButton className={`w-full !bg-amber-500 hover:!bg-amber-600 ${!canBorrow || total === 0 ? "pointer-events-none opacity-50" : ""}`} pendingText="רושם..." busy={busy}>
          שאילת הציוד שנבחר
        </SubmitButton>
        <p className="text-xs text-navy/55">מספר הזהות נשמר ברישום ההשאלות ונראה להנהלה בלבד. יש להחזיר את הציוד בסוף ההפסקה.</p>
      </aside>
    </form>
  );
}
