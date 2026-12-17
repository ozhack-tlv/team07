"use client";

import { useActionState, useMemo, useState } from "react";
import { submitBooking } from "@/app/actions";
import { hourOverlapsBreak } from "@/lib/breaks";
import { SubmitButton, keepFormOnSubmit } from "@/components/ui";
import { type Facility, addDays, formatDate, formatHour, formatPrice, priceFor, splitList } from "@/lib/constants";
import type { Availability } from "@/lib/data";

const DAY_NAMES = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

export function BookingWidget({ facility: f, availability, today, isCourt }: { facility: Facility; availability: Availability; today: string; isCourt: boolean }) {
  const [state, action, busy] = useActionState(submitBooking, null);
  const [monthOffset, setMonthOffset] = useState(0);
  const [date, setDate] = useState<string | null>(null);
  const activities = splitList(f.activities);
  const [activity, setActivity] = useState(activities.length === 1 ? activities[0] : "");
  const [range, setRange] = useState<[number, number] | null>(null); // inclusive hours

  const nowHour = useMemo(() => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", hour12: false }).format(new Date())) % 24, []);
  const allHours = useMemo(() => Array.from({ length: f.close_hour - f.open_hour }, (_, i) => f.open_hour + i), [f]);

  const blockedMap = useMemo(() => new Map(availability.blocked.map((b) => [b.date, b.reason])), [availability]);
  const takenHours = (d: string) => {
    const set = new Set<number>();
    for (const b of availability.booked) if (b.date === d) for (let h = b.start; h < b.end; h++) set.add(h);
    if (isCourt) for (const h of allHours) if (hourOverlapsBreak(h, d)) set.add(h);
    if (d === today) for (let h = 0; h <= nowHour; h++) set.add(h);
    return set;
  };
  const freeCount = (d: string) => (d < today || blockedMap.has(d) ? 0 : allHours.filter((h) => !takenHours(d).has(h)).length);

  // Calendar grid for the visible month
  const [ty, tm] = today.split("-").map(Number);
  const first = new Date(Date.UTC(ty, tm - 1 + monthOffset, 1));
  const monthLabel = new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric", timeZone: "UTC" }).format(first);
  const lead = first.getUTCDay();
  const daysInMonth = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array(lead).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => first.toISOString().slice(0, 8) + String(i + 1).padStart(2, "0")),
  ];
  const maxDate = addDays(today, 90);

  const taken = date ? takenHours(date) : new Set<number>();
  const pickHour = (h: number) => {
    if (taken.has(h)) return;
    if (!range || range[0] !== range[1]) return setRange([h, h]);
    const [lo, hi] = [Math.min(range[0], h), Math.max(range[0], h)];
    const ok = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).every((x) => !taken.has(x));
    setRange(ok ? [lo, hi] : [h, h]);
  };
  const hours = range ? range[1] - range[0] + 1 : 0;
  const price = priceFor(f.price_per_hour, hours);

  return (
    <aside className="h-fit rounded-3xl bg-white p-5 shadow-xl ring-1 ring-navy/10 sm:p-6 lg:sticky lg:top-20">
      <h2 className="text-xl font-extrabold">הזמנת מתקן</h2>
      <p className="mb-4 text-sm text-navy/60">1. בחרו תאריך · 2. בחרו שעות · 3. מלאו פרטים</p>

      <div className="rounded-2xl bg-sand p-3">
        <div className="mb-2 flex items-center justify-between">
          <button type="button" disabled={monthOffset === 0} onClick={() => setMonthOffset(monthOffset - 1)} className="size-9 rounded-lg text-lg hover:bg-white disabled:opacity-30" aria-label="חודש קודם">›</button>
          <div className="font-bold">{monthLabel}</div>
          <button type="button" disabled={monthOffset >= 3} onClick={() => setMonthOffset(monthOffset + 1)} className="size-9 rounded-lg text-lg hover:bg-white disabled:opacity-30" aria-label="חודש הבא">‹</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-navy/50">
          {DAY_NAMES.map((d) => <div key={d} className="py-1">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <div key={i} />;
            const free = d > maxDate ? 0 : freeCount(d);
            const blocked = blockedMap.has(d);
            const selected = d === date;
            return (
              <button
                type="button"
                key={d}
                disabled={free === 0}
                title={blocked ? blockedMap.get(d) || "חסום" : free === 0 ? "אין זמינות" : `${free} שעות פנויות`}
                onClick={() => { setDate(d); setRange(null); }}
                className={`relative aspect-square rounded-xl text-sm font-semibold transition ${
                  selected ? "bg-brand text-white shadow-md" : free > 0 ? "bg-white hover:ring-2 hover:ring-brand" : "text-navy/25 line-through"
                } ${d === today && !selected ? "ring-1 ring-navy/40" : ""}`}
              >
                {Number(d.slice(8))}
                {free > 0 && !selected && <span className={`absolute bottom-1 start-1/2 size-1 -translate-x-1/2 rounded-full ${free < allHours.length / 2 ? "bg-amber-500" : "bg-brand"}`} />}
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex gap-4 text-xs text-navy/55">
          <span>● <span className="text-brand">זמין</span></span>
          <span>● <span className="text-amber-500">מתמלא</span></span>
          <span className="line-through">תפוס/חסום</span>
        </div>
      </div>

      {date && (
        <div className="pop mt-5">
          <h3 className="mb-2 font-bold">{formatDate(date)}</h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {allHours.map((h) => {
              const isTaken = taken.has(h);
              const sel = range && h >= range[0] && h <= range[1];
              return (
                <button
                  type="button"
                  key={h}
                  disabled={isTaken}
                  onClick={() => pickHour(h)}
                  className={`rounded-lg py-2 text-sm font-semibold transition ${
                    sel ? "bg-brand text-white" : isTaken ? "bg-navy/5 text-navy/30 line-through" : "bg-white ring-1 ring-navy/15 hover:ring-brand"
                  }`}
                >
                  {formatHour(h)}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-navy/55">לחיצה על שעת התחלה ואז על שעת סיום (השעה האחרונה כלולה).{isCourt && " שעות שחופפות להפסקות (בימים א׳–ה׳) סגורות להשכרה בתשלום."}</p>
        </div>
      )}

      {range && date && (
        <form onSubmit={keepFormOnSubmit(action)} className="pop mt-5 space-y-3">
          <input type="hidden" name="facilityId" value={f.id} />
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="start" value={range[0]} />
          <input type="hidden" name="end" value={range[1] + 1} />
          <input type="hidden" name="activity" value={activity} />
          {activities.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-bold">איזו פעילות?</legend>
              <div className="flex flex-wrap gap-2">
                {activities.map((a) => (
                  <button type="button" key={a} onClick={() => setActivity(a)} className={`rounded-xl px-4 py-2 text-sm font-bold ring-1 transition ${activity === a ? "bg-brand text-white ring-brand" : "bg-white ring-navy/20 hover:ring-brand"}`}>{a}</button>
                ))}
              </div>
              {activities.length > 1 && <p className="text-xs text-navy/55">ההזמנה חוסמת את כל המגרש, גם לפעילות האחרת.</p>}
              {!activity && <p className="text-xs font-semibold text-rose-600">נא לבחור פעילות</p>}
            </fieldset>
          )}

          <div className="rounded-2xl bg-brand/10 p-4">
            {price.total == null ? (
              <div className="text-sm font-semibold">{hours} שעות · המחיר יקבע על ידי ההנהלה</div>
            ) : (
              <>
                <div className="flex justify-between text-sm"><span>{hours} שעות × {formatPrice(f.price_per_hour!)}</span><span>{formatPrice(price.base!)}</span></div>
                {price.discount > 0 && (
                  <div className="flex justify-between text-sm text-brand-dark"><span>הנחת משך {price.discount * 100}%</span><span>−{formatPrice(price.saved)}</span></div>
                )}
                <div className="mt-2 flex justify-between border-t border-brand/20 pt-2 text-xl font-extrabold"><span>סה״כ</span><span>{formatPrice(price.total)}</span></div>
              </>
            )}
            <div className="mt-1 text-xs text-navy/60">{formatHour(range[0])}–{formatHour(range[1] + 1)}</div>
          </div>

          {[
            ["name", "שם מלא", "text", "name"],
            ["email", "אימייל", "email", "email"],
            ["phone", "טלפון", "tel", "tel"],
          ].map(([n, label, type, ac]) => (
            <input key={n} name={n} type={type} autoComplete={ac} required placeholder={label} className="w-full rounded-xl border-0 bg-sand px-4 py-3 ring-1 ring-navy/10 focus:ring-2 focus:ring-brand focus:outline-none" />
          ))}
          <textarea name="purpose" rows={2} placeholder="מטרת ההשכרה (למשל: אימון קבוצת נוער)" className="w-full resize-none rounded-xl border-0 bg-sand px-4 py-3 ring-1 ring-navy/10 focus:ring-2 focus:ring-brand focus:outline-none" />
          {state?.error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{state.error}</p>}
          <SubmitButton className={`w-full text-lg ${activities.length > 0 && !activity ? "pointer-events-none opacity-50" : ""}`} pendingText="שולח בקשה..." busy={busy}>שליחת בקשת הזמנה</SubmitButton>
          <p className="text-center text-xs text-navy/55">ההזמנה תישלח לאישור הנהלת בית הספר. אין חיוב בשלב זה.</p>
        </form>
      )}
    </aside>
  );
}
