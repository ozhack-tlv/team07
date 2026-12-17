"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/ui";
import { BREAKS } from "@/lib/breaks";
import { adminReserveAction } from "../lending-actions";

const field = "w-full rounded-xl bg-sand px-3 py-2.5 ring-1 ring-navy/10 focus:ring-2 focus:ring-brand focus:outline-none";

export function AdminReserveForm({ teachers, courts, today }: { teachers: { id: number; name: string }[]; courts: { id: number; name: string }[]; today: string }) {
  const [state, action, busy] = useActionState(adminReserveAction, null);
  return (
    <form action={action} className="grid gap-3 rounded-2xl bg-white p-5 ring-1 ring-navy/10 sm:grid-cols-2 lg:grid-cols-5">
      <h3 className="font-extrabold sm:col-span-2 lg:col-span-5">➕ שמירה עבור מורה</h3>
      <select name="teacherId" required className={field} defaultValue=""><option value="" disabled>מורה</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
      <select name="facilityId" required className={field}>{courts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <input type="date" name="date" required min={today} className={field} />
      <select name="breakNo" className={field}>{BREAKS.map((b) => <option key={b.no} value={b.no}>{b.label} ({b.start}–{b.end})</option>)}</select>
      <SubmitButton busy={busy} pendingText="שומר...">הוספה</SubmitButton>
      <input name="note" maxLength={120} placeholder="הערה (לא חובה)" className={`${field} sm:col-span-2 lg:col-span-5`} />
      {state?.error && <p role="alert" className="text-sm font-medium text-rose-600 sm:col-span-2 lg:col-span-5">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm font-bold text-emerald-700 sm:col-span-2 lg:col-span-5">{state.ok}</p>}
    </form>
  );
}
