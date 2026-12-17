"use client";

import { useActionState } from "react";
import { SubmitButton, keepFormOnSubmit } from "@/components/ui";
import { teacherLogin } from "./actions";

const field = "w-full rounded-xl bg-sand px-4 py-3 ring-1 ring-navy/10 focus:ring-2 focus:ring-emerald-500 focus:outline-none";

export function TeacherLogin() {
  const [state, action, busy] = useActionState(teacherLogin, null);
  return (
    <form onSubmit={keepFormOnSubmit(action)} className="mx-auto my-10 max-w-sm space-y-4 rounded-3xl bg-white p-8 shadow-xl ring-1 ring-navy/10">
      <div className="text-center">
        <div className="text-4xl">🧑‍🏫</div>
        <h1 className="mt-2 text-2xl font-extrabold">כניסת מורים</h1>
        <p className="text-sm text-navy/60">התחברו עם החשבון האישי שלכם כדי לנהל את שמירת המגרשים בהפסקות</p>
      </div>
      <input name="email" type="email" required autoFocus autoComplete="username" dir="ltr" placeholder="אימייל" className={`${field} text-start`} />
      <input name="password" type="password" required autoComplete="current-password" dir="ltr" placeholder="סיסמה" className={`${field} text-start`} />
      {state?.error && <p role="alert" className="text-center text-sm font-medium text-rose-600">{state.error}</p>}
      <SubmitButton busy={busy} pendingText="מתחבר..." className="w-full !bg-emerald-600 hover:!bg-emerald-700">כניסה</SubmitButton>
      <p className="text-center text-xs text-navy/45">אין לכם חשבון? פנו להנהלת בית הספר.</p>
    </form>
  );
}
