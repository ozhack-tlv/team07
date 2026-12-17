import { Suspense } from "react";
import { listTeachers } from "@/lib/teachers";
import { AdminShell } from "../AdminShell";
import { toggleTeacherAction } from "../teacher-actions";
import { NewTeacherForm, ResetPasswordForm } from "./TeacherAdminForms";

export default function AdminTeachers() {
  return (
    <main>
      <Suspense fallback={<div className="mx-auto my-10 h-64 max-w-6xl animate-pulse rounded-2xl bg-navy/5" />}>
        <AdminShell current="/admin/teachers">{Content}</AdminShell>
      </Suspense>
    </main>
  );
}

async function Content() {
  const teachers = await listTeachers();
  return (
    <div className="space-y-8">
      <div>
        <h2 className="mb-1 text-2xl font-extrabold">🧑‍🏫 חשבונות מורים</h2>
        <p className="text-sm text-navy/60">רק המורים שנוצר להם חשבון כאן יכולים לשמור מגרשים בהפסקות. תלמידים לא יכולים להירשם בעצמם. מסרו למורה את האימייל והסיסמה, והוא יכנס דרך ״אזור מורים״.</p>
      </div>
      <NewTeacherForm />
      <ul className="space-y-2">
        {teachers.map((t) => (
          <li key={t.id} className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-white px-5 py-3 ring-1 ring-navy/10 ${t.active ? "" : "opacity-60"}`}>
            <div className="min-w-40">
              <div className="font-bold">{t.name}</div>
              <div className="text-sm text-navy/60" dir="ltr">{t.email}</div>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${t.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{t.active ? "פעיל" : "מושבת"}</span>
            <div className="ms-auto flex flex-wrap items-center gap-3">
              <ResetPasswordForm id={t.id} />
              <form action={toggleTeacherAction}>
                <input type="hidden" name="id" value={t.id} /><input type="hidden" name="active" value={String(!t.active)} />
                <button className="rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 ring-navy/20 hover:bg-navy/5">{t.active ? "השבתה" : "הפעלה"}</button>
              </form>
            </div>
          </li>
        ))}
        {teachers.length === 0 && <p className="rounded-2xl bg-white py-8 text-center text-navy/55 ring-1 ring-navy/10">עדיין אין חשבונות מורים</p>}
      </ul>
    </div>
  );
}
