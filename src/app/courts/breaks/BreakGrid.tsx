"use client";

import { useActionState, useState } from "react";
import { type ReserveState, reserveCourtAction } from "@/app/lending-actions";
import { SubmitButton, keepFormOnSubmit } from "@/components/ui";
import { BREAKS } from "@/lib/breaks";
import { FACILITY_TYPES, type FacilityType } from "@/lib/constants";

export type Cell = { state: "free" | "reserved" | "past" | "closed"; who?: string };
type Court = { id: number; name: string; type: FacilityType };

const field = "w-full rounded-xl bg-sand px-4 py-3 ring-1 ring-navy/10 focus:ring-2 focus:ring-emerald-500 focus:outline-none";

export function BreakGrid({ courts, date, dateLabel, cells, currentBreakNo }: { courts: Court[]; date: string; dateLabel: string; cells: Record<string, Cell>; currentBreakNo: number | null }) {
  const [state, action, busy] = useActionState<ReserveState, FormData>(reserveCourtAction, null);
  const [sel, setSel] = useState<{ court: Court; breakNo: number } | null>(null);
  const brk = sel ? BREAKS.find((b) => b.no === sel.breakNo)! : null;

  return (
    <div className="space-y-5">
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-navy/10">
        <table className="w-full min-w-[34rem] border-collapse text-center">
          <thead>
            <tr className="border-b border-navy/10 bg-emerald-50">
              <th className="p-3 text-start text-sm">מגרש</th>
              {BREAKS.map((b) => (
                <th key={b.no} className={`p-3 text-sm ${currentBreakNo === b.no ? "text-emerald-700" : ""}`}>
                  {b.label}
                  <div className="font-extrabold" dir="ltr">{b.start}–{b.end}</div>
                  {currentBreakNo === b.no && <div className="text-xs">● עכשיו</div>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {courts.map((c) => (
              <tr key={c.id} className="border-b border-navy/5 last:border-0">
                <td className="p-3 text-start font-bold">{FACILITY_TYPES[c.type].emoji} {c.name}</td>
                {BREAKS.map((b) => {
                  const cell = cells[`${c.id}-${b.no}`];
                  const picked = sel?.court.id === c.id && sel.breakNo === b.no;
                  return (
                    <td key={b.no} className="p-2">
                      {cell.state === "free" ? (
                        <button type="button" onClick={() => setSel({ court: c, breakNo: b.no })} className={`w-full rounded-xl px-2 py-3 text-sm font-bold transition ${picked ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"}`}>
                          פנוי · שמירה
                        </button>
                      ) : (
                        <div className={`rounded-xl px-2 py-3 text-sm ${cell.state === "reserved" ? "bg-rose-50 font-semibold text-rose-700" : "bg-navy/5 text-navy/40"}`}>
                          {cell.state === "reserved" ? `שמור · ${cell.who}` : cell.state === "past" ? "הסתיימה" : "סגור"}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {state?.ok && <p className="pop rounded-2xl bg-emerald-50 p-4 font-bold text-emerald-800 ring-1 ring-emerald-200">{state.ok}</p>}

      {sel && brk && !state?.ok && (
        <form onSubmit={keepFormOnSubmit(action)} className="pop max-w-md space-y-3 rounded-2xl bg-white p-5 shadow-lg ring-1 ring-emerald-200">
          <input type="hidden" name="facilityId" value={sel.court.id} />
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="breakNo" value={sel.breakNo} />
          <h2 className="text-lg font-extrabold">שמירת מגרש (חינם)</h2>
          <p className="text-sm text-navy/65">{sel.court.name} · {dateLabel} · {brk.label} <span dir="ltr">{brk.start}–{brk.end}</span></p>
          <input name="name" required placeholder="שם מלא" className={field} />
          <input name="className" placeholder="כיתה (למשל י׳ 2)" className={field} />
          {state?.error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{state.error}</p>}
          <SubmitButton className="w-full !bg-emerald-600 hover:!bg-emerald-700" pendingText="שומר..." busy={busy}>שמירת המגרש</SubmitButton>
        </form>
      )}
    </div>
  );
}
