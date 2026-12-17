"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/ui";
import { BREAKS } from "@/lib/breaks";
import { cancelReservationAction } from "./actions";

export type MyReservation = { id: number; facilityId: number; courtName: string; date: string; dateLabel: string; weekStart: string; breakNo: number; note: string };

export function MyReservations({ items }: { items: MyReservation[] }) {
  const [state, cancel, busy] = useActionState(cancelReservationAction, null);
  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-navy/10">
      <h2 className="mb-3 text-lg font-extrabold">ההזמנות הקרובות שלי</h2>
      {state?.error && <p role="alert" className="mb-3 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{state.error}</p>}
      {items.length === 0 ? (
        <p className="text-sm text-navy/55">עדיין אין לכם הזמנות. בחרו משבצת פנויה בלוח כדי לשמור מגרש.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((r) => {
            const b = BREAKS.find((x) => x.no === r.breakNo);
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-sand px-4 py-2.5 text-sm">
                <span className="font-bold">{r.courtName}</span>
                <span>{r.dateLabel} · {b?.label} <span dir="ltr">({b?.start}–{b?.end})</span></span>
                {r.note && <span className="text-navy/55">{r.note}</span>}
                <span className="ms-auto flex items-center gap-3">
                  <Link href={`/teachers?court=${r.facilityId}&week=${r.weekStart}`} scroll={false} className="font-semibold text-emerald-700 underline">הצגה / עריכה</Link>
                  <form action={cancel} onSubmit={(e) => { if (!confirm("לבטל את ההזמנה?")) e.preventDefault(); }}>
                    <input type="hidden" name="id" value={r.id} />
                    <SubmitButton busy={busy} pendingText="..." className="!rounded-lg !bg-transparent !px-0 !py-0 text-sm !font-semibold !text-rose-600 underline hover:!bg-transparent">ביטול</SubmitButton>
                  </form>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
