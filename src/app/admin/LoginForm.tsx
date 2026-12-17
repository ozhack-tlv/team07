"use client";
import { useActionState } from "react";
import { SubmitButton } from "@/components/ui";
import { adminLogin } from "./actions";

export function LoginForm() {
  const [state, action] = useActionState(adminLogin, null);
  return (
    <form action={action} className="mx-auto my-16 max-w-sm space-y-4 rounded-3xl bg-white p-8 shadow-xl ring-1 ring-navy/10">
      <div className="text-center">
        <div className="text-4xl">🔐</div>
        <h1 className="mt-2 text-2xl font-extrabold">כניסת הנהלה</h1>
        <p className="text-sm text-navy/60">הזינו את קוד הניהול של בית הספר</p>
      </div>
      <input name="code" type="password" required autoFocus placeholder="קוד ניהול" className="w-full rounded-xl bg-sand px-4 py-3 ring-1 ring-navy/10 focus:ring-2 focus:ring-brand focus:outline-none" />
      {state?.error && <p role="alert" className="text-center text-sm font-medium text-rose-600">{state.error}</p>}
      <SubmitButton className="w-full">כניסה</SubmitButton>
      <p className="text-center text-xs text-navy/45">קוד הדגמה: ozadmin</p>
    </form>
  );
}
