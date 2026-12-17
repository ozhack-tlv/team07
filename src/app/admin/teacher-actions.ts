"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { createTeacher, resetTeacherPassword, setTeacherActive } from "@/lib/teachers";

async function guard() {
  if (!(await isAdmin())) redirect("/admin");
}

export type TeacherFormState = { error?: string; ok?: string } | null;

export async function createTeacherAction(_prev: TeacherFormState, fd: FormData): Promise<TeacherFormState> {
  await guard();
  const res = await createTeacher({
    name: String(fd.get("name") ?? "").slice(0, 80),
    email: String(fd.get("email") ?? "").slice(0, 200),
    password: String(fd.get("password") ?? "").slice(0, 200),
  });
  revalidatePath("/admin/teachers");
  return res.ok ? { ok: "חשבון המורה נוצר. מסרו למורה את האימייל והסיסמה." } : { error: res.error };
}

export async function resetPasswordAction(_prev: TeacherFormState, fd: FormData): Promise<TeacherFormState> {
  await guard();
  const res = await resetTeacherPassword(Number(fd.get("id")), String(fd.get("password") ?? "").slice(0, 200));
  return res.ok ? { ok: "הסיסמה עודכנה" } : { error: res.error };
}

export async function toggleTeacherAction(fd: FormData) {
  await guard();
  await setTeacherActive(Number(fd.get("id")), fd.get("active") === "true");
  revalidatePath("/admin/teachers");
}
