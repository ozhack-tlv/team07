"use client";

import { useActionState } from "react";
import { SubmitButton, keepFormOnSubmit } from "@/components/ui";
import { createTeacherAction, resetPasswordAction } from "../teacher-actions";

const field = "w-full rounded-xl bg-sand px-4 py-2.5 ring-1 ring-navy/10 focus:ring-2 focus:ring-brand focus:outline-none";

export function NewTeacherForm() {
  const [state, action, busy] = useActionState(createTeacherAction, null);
  return (
    <form onSubmit={keepFormOnSubmit(action)} key={state?.ok ? "done" : "new"} className="grid gap-3 rounded-2xl bg-white p-5 ring-1 ring-navy/10 sm:grid-cols-2">
      <h2 className="text-lg font-extrabold sm:col-span-2">➕ הוספת מורה</h2>
      <input name="name" required placeholder="שם המורה" className={field} />
      <input name="email" type="email" required dir="ltr" placeholder="אימייל" className={`${field} text-start`} />
      <input name="password" type="text" required minLength={6} dir="ltr" placeholder="סיסמה ראשונית (לפחות 6 תווים)" autoComplete="off" className={`${field} text-start sm:col-span-2`} />
      {state?.error && <p role="alert" className="text-sm font-medium text-rose-600 sm:col-span-2">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm font-bold text-emerald-700 sm:col-span-2">{state.ok}</p>}
      <SubmitButton busy={busy} pendingText="יוצר..." className="sm:col-span-2">יצירת חשבון</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ id }: { id: number }) {
  const [state, action, busy] = useActionState(resetPasswordAction, null);
  return (
    <form action={action} key={state?.ok ? "done" : "reset"} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input name="password" type="text" required minLength={6} dir="ltr" placeholder="סיסמה חדשה" autoComplete="off" className="w-40 rounded-lg bg-sand px-3 py-1.5 text-sm ring-1 ring-navy/10 text-start" />
      <SubmitButton busy={busy} pendingText="..." className="!rounded-lg !px-3 !py-1.5 text-sm">איפוס סיסמה</SubmitButton>
      {state?.error && <span role="alert" className="text-xs font-medium text-rose-600">{state.error}</span>}
      {state?.ok && <span role="status" className="text-xs font-bold text-emerald-700">{state.ok}</span>}
    </form>
  );
}
