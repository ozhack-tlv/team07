import { BREAKS, type Now, currentBreak, nextBreak } from "@/lib/breaks";
import { formatDate } from "@/lib/constants";

export function BreakSchedule({ activeNo, tone = "amber" }: { activeNo?: number | null; tone?: "amber" | "emerald" }) {
  const on = tone === "amber" ? "bg-amber-500 text-white" : "bg-emerald-600 text-white";
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {BREAKS.map((b) => (
        <div key={b.no} className={`rounded-xl px-4 py-3 text-center ring-1 ring-navy/10 ${activeNo === b.no ? on : "bg-white"}`}>
          <div className="text-sm font-semibold">{b.label}</div>
          <div className="text-xl font-extrabold" dir="ltr">{b.start}–{b.end}</div>
        </div>
      ))}
    </div>
  );
}

export function BreakStatus({ now }: { now: Now }) {
  const cur = currentBreak(now);
  const nxt = nextBreak(now);
  return (
    <div className={`rounded-2xl p-5 ${cur ? "bg-emerald-50 ring-1 ring-emerald-200" : "bg-navy/5 ring-1 ring-navy/10"}`}>
      {cur ? (
        <>
          <p className="text-lg font-extrabold text-emerald-800">🟢 עכשיו: {cur.label} ({cur.start}–{cur.end})</p>
          <p className="text-sm text-emerald-800/80">אפשר להשאיל ציוד עד סוף ההפסקה.</p>
        </>
      ) : (
        <>
          <p className="text-lg font-extrabold">⏸️ עכשיו לא בהפסקה</p>
          <p className="text-sm text-navy/65">
            ההפסקה הבאה: {nxt.brk.label} ({nxt.brk.start}–{nxt.brk.end}){nxt.date !== now.date && <> ב{formatDate(nxt.date)}</>}
          </p>
        </>
      )}
      <div className="mt-4"><BreakSchedule activeNo={cur?.no} /></div>
    </div>
  );
}
