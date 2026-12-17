"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { SubmitButton, keepFormOnSubmit } from "@/components/ui";
import { BREAKS } from "@/lib/breaks";
import { FACILITY_TYPES } from "@/lib/constants";
import type { Cell, Week } from "@/lib/week-schedule";
import { type ActionState, cancelReservationAction, reserveAction, updateReservationAction } from "./actions";

const field = "w-full rounded-xl bg-sand px-3 py-2.5 ring-1 ring-navy/10 focus:ring-2 focus:ring-emerald-500 focus:outline-none";

const dayName = (iso: string) => new Intl.DateTimeFormat("he-IL", { weekday: "long", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
const dayShort = (iso: string) => new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

type Sel = { date: string; breakNo: number };

// Weekly schedule of one court. `mode="public"` is read-only and never receives teacher names.
export function ScheduleBoard({ week, mode, basePath }: { week: Week; mode: "teacher" | "public"; basePath: string }) {
  const [sel, setSel] = useState<Sel | null>(null);
  const court = week.courts.find((c) => c.id === week.courtId) ?? null;
  const editable = mode === "teacher";
  const href = (courtId: number | null, start: string) => `${basePath}?court=${courtId ?? ""}&week=${start}`;

  const [notice, setNotice] = useState<string | null>(null);
  // After a successful action: close the panel and show that action's message (and only that one).
  const done = (run: (p: ActionState, fd: FormData) => Promise<ActionState>) =>
    async (prev: ActionState, fd: FormData) => {
      const res = await run(prev, fd);
      setNotice(res?.ok ?? null);
      if (res?.ok) setSel(null);
      return res;
    };
  const [reserveState, reserve, reserving] = useActionState(done(reserveAction), null);
  const [updateState, update, updating] = useActionState(done(updateReservationAction), null);
  const [cancelState, cancel, cancelling] = useActionState(done(cancelReservationAction), null);

  if (!court) return <p className="rounded-2xl bg-white py-10 text-center ring-1 ring-navy/10">אין כרגע מגרשים פתוחים לשימוש בהפסקות</p>;

  const picked = sel ? week.cells[`${sel.date}|${sel.breakNo}`] : null;
  const pickedBreak = sel ? BREAKS.find((b) => b.no === sel.breakNo)! : null;
  const lastWeekLabel = `${dayShort(week.days[0])} – ${dayShort(week.days[4])}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="בחירת מגרש">
        {week.courts.map((c) => (
          <Link key={c.id} href={href(c.id, week.start)} scroll={false} onClick={() => setSel(null)} role="tab" aria-selected={c.id === court.id}
            className={`rounded-full px-4 py-2 text-sm font-bold ring-1 transition ${c.id === court.id ? "bg-emerald-600 text-white ring-emerald-600" : "bg-white ring-navy/15 hover:ring-emerald-500"}`}>
            {FACILITY_TYPES[c.type].emoji} {c.name}
          </Link>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-navy/10">
        {week.prevWeek ? <Link href={href(court.id, week.prevWeek)} scroll={false} onClick={() => setSel(null)} className="rounded-lg px-3 py-1.5 text-sm font-bold ring-1 ring-navy/15 hover:bg-navy/5">→ שבוע קודם</Link> : <span className="px-3 py-1.5 text-sm text-navy/30">→ שבוע קודם</span>}
        <div className="text-center">
          <div className="font-extrabold">{court.name}</div>
          <div className="text-sm text-navy/60">שבוע {lastWeekLabel}</div>
        </div>
        {week.nextWeek ? <Link href={href(court.id, week.nextWeek)} scroll={false} onClick={() => setSel(null)} className="rounded-lg px-3 py-1.5 text-sm font-bold ring-1 ring-navy/15 hover:bg-navy/5">שבוע הבא ←</Link> : <span className="px-3 py-1.5 text-sm text-navy/30">שבוע הבא ←</span>}
      </div>

      {notice && <p role="status" className="pop rounded-2xl bg-emerald-50 p-4 font-bold text-emerald-800 ring-1 ring-emerald-200">{notice}</p>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {week.days.map((date) => (
          <section key={date} className={`rounded-2xl bg-white p-3 ring-1 ${date === week.today ? "ring-2 ring-emerald-500" : "ring-navy/10"}`}>
            <h3 className="mb-2 flex items-baseline justify-between px-1">
              <span className="font-extrabold">{dayName(date)}</span>
              <span className="text-sm text-navy/55">{dayShort(date)}{date === week.today && " · היום"}</span>
            </h3>
            <div className="space-y-2">
              {BREAKS.map((b) => {
                const cell = week.cells[`${date}|${b.no}`];
                const isSel = sel?.date === date && sel.breakNo === b.no;
                return (
                  <SlotButton key={b.no} cell={cell} selected={isSel} live={date === week.today && week.nowBreakNo === b.no} interactive={editable && (cell.state === "free" || !!cell.mine) && cell.state !== "past"}
                    label={b.label} time={`${b.start}–${b.end}`} onPick={() => { setNotice(null); setSel(isSel ? null : { date, breakNo: b.no }); }} />
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <Legend editable={editable} />

      {editable && sel && picked && pickedBreak && (
        <div className="pop sticky bottom-3 z-20 mx-auto max-w-xl rounded-2xl bg-white p-5 shadow-2xl ring-2 ring-emerald-300">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">{picked.mine ? "עריכת ההזמנה שלכם" : "שמירת המגרש"}</h2>
              <p className="text-sm text-navy/65">{court.name} · {dayName(sel.date)} {dayShort(sel.date)} · {pickedBreak.label} <span dir="ltr">{pickedBreak.start}–{pickedBreak.end}</span></p>
            </div>
            <button type="button" onClick={() => setSel(null)} aria-label="סגירה" className="rounded-lg px-2 text-xl text-navy/50 hover:bg-navy/5">✕</button>
          </div>

          {picked.mine && picked.id ? (
            <div className="space-y-3">
              <form onSubmit={keepFormOnSubmit(update)} className="space-y-3">
                <input type="hidden" name="id" value={picked.id} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="text-sm font-semibold">מגרש
                    <select name="facilityId" defaultValue={court.id} className={`mt-1 ${field}`}>
                      {week.courts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">תאריך
                    <input type="date" name="date" defaultValue={sel.date} min={week.today} required className={`mt-1 ${field}`} />
                  </label>
                  <label className="text-sm font-semibold">הפסקה
                    <select name="breakNo" defaultValue={sel.breakNo} className={`mt-1 ${field}`}>
                      {BREAKS.map((b) => <option key={b.no} value={b.no}>{b.label} ({b.start}–{b.end})</option>)}
                    </select>
                  </label>
                </div>
                <input name="note" defaultValue={picked.note ?? ""} maxLength={120} placeholder="הערה (לא חובה, למשל: שיעור ספורט י׳ 2)" className={field} />
                {updateState?.error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{updateState.error}</p>}
                <SubmitButton busy={updating} pendingText="שומר..." className="w-full !bg-emerald-600 hover:!bg-emerald-700">שמירת שינויים</SubmitButton>
              </form>
              <form action={cancel} onSubmit={(e) => { if (!confirm("לבטל את ההזמנה?")) e.preventDefault(); }}>
                <input type="hidden" name="id" value={picked.id} />
                {cancelState?.error && <p role="alert" className="mb-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{cancelState.error}</p>}
                <SubmitButton busy={cancelling} pendingText="מבטל..." className="w-full !bg-white !text-rose-600 ring-1 ring-rose-200 hover:!bg-rose-50">ביטול ההזמנה</SubmitButton>
              </form>
            </div>
          ) : (
            <form onSubmit={keepFormOnSubmit(reserve)} className="space-y-3">
              <input type="hidden" name="facilityId" value={court.id} />
              <input type="hidden" name="date" value={sel.date} />
              <input type="hidden" name="breakNo" value={sel.breakNo} />
              <input name="note" maxLength={120} placeholder="הערה (לא חובה, למשל: שיעור ספורט י׳ 2)" className={field} />
              {reserveState?.error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{reserveState.error}</p>}
              <SubmitButton busy={reserving} pendingText="שומר..." className="w-full !bg-emerald-600 hover:!bg-emerald-700">שמירת המגרש</SubmitButton>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

function SlotButton({ cell, selected, live, interactive, label, time, onPick }: { cell: Cell; selected: boolean; live: boolean; interactive: boolean; label: string; time: string; onPick: () => void }) {
  const base = "flex w-full flex-col items-start rounded-xl px-3 py-2.5 text-start transition";
  const head = (
    <span className="flex w-full items-center justify-between gap-2 text-xs font-semibold opacity-80">
      <span>{label}</span>
      {live && <span className="text-emerald-700">● עכשיו</span>}
    </span>
  );
  const timeEl = <span className="text-sm font-extrabold" dir="ltr">{time}</span>;

  let tone: string, status: string;
  if (cell.mine) { tone = "bg-navy text-white ring-1 ring-navy"; status = `✔ ההזמנה שלי${cell.note ? ` · ${cell.note}` : ""}`; }
  else if (cell.state === "free") { tone = "bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200"; status = interactive ? "פנוי · לחצו לשמירה" : "פנוי"; }
  else if (cell.state === "reserved") { tone = "bg-rose-50 text-rose-800 ring-1 ring-rose-200"; status = cell.who ? `שמור · ${cell.who}${cell.note ? ` · ${cell.note}` : ""}` : "שמור למורה"; }
  else if (cell.state === "closed") { tone = "bg-navy/5 text-navy/45"; status = "סגור"; }
  else { tone = "bg-navy/5 text-navy/40"; status = cell.who ? `הסתיימה · ${cell.who}` : "הסתיימה"; }

  const inner = (<>{head}{timeEl}<span className="mt-0.5 text-xs font-semibold leading-snug">{status}</span></>);
  if (!interactive) return <div className={`${base} ${tone}`}>{inner}</div>;
  return (
    <button type="button" onClick={onPick} aria-pressed={selected}
      className={`${base} ${tone} ${selected ? "ring-2 !ring-emerald-500" : cell.mine ? "hover:bg-navy/90" : "hover:bg-emerald-100"} cursor-pointer active:scale-[.98]`}>
      {inner}
    </button>
  );
}

function Legend({ editable }: { editable: boolean }) {
  const items: [string, string][] = [["bg-emerald-200", "פנוי"], ["bg-rose-200", "שמור"], ...(editable ? [["bg-navy", "ההזמנה שלי"] as [string, string]] : []), ["bg-navy/15", "הסתיימה / סגור"]];
  return (
    <ul className="flex flex-wrap gap-4 text-xs text-navy/65">
      {items.map(([c, l]) => <li key={l} className="flex items-center gap-1.5"><span className={`size-3 rounded ${c}`} />{l}</li>)}
    </ul>
  );
}
