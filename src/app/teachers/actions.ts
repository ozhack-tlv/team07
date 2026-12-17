"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cancelBreakReservation, reserveBreakCourt, updateBreakReservation } from "@/lib/lending";
import { checkTeacherLogin, endTeacherSession, getTeacher, startTeacherSession } from "@/lib/teachers";

export type ActionState = { error?: string; ok?: string } | null;

export async function teacherLogin(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const teacher = await checkTeacherLogin(String(fd.get("email") ?? "").slice(0, 200), String(fd.get("password") ?? "").slice(0, 200));
  if (!teacher) return { error: "אימייל או סיסמה שגויים, או שהחשבון לא פעיל" };
  await startTeacherSession(teacher.id);
  redirect("/teachers");
}

export async function teacherLogout() {
  await endTeacherSession();
  redirect("/teachers");
}

function refresh() {
  revalidatePath("/teachers");
  revalidatePath("/courts/breaks");
  revalidatePath("/admin/breaks");
}

const slotFrom = (fd: FormData) => ({
  facilityId: Number(fd.get("facilityId")),
  date: String(fd.get("date") ?? ""),
  breakNo: Number(fd.get("breakNo")),
  note: String(fd.get("note") ?? "").slice(0, 200),
});

export async function reserveAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const teacher = await getTeacher();
  if (!teacher) return { error: "פג תוקף ההתחברות. התחברו מחדש." };
  const res = await reserveBreakCourt(teacher.id, slotFrom(fd));
  refresh();
  return res.ok ? { ok: "המגרש נשמר עבורכם ✔" } : { error: res.error };
}

export async function updateReservationAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const teacher = await getTeacher();
  if (!teacher) return { error: "פג תוקף ההתחברות. התחברו מחדש." };
  const res = await updateBreakReservation({ teacherId: teacher.id }, Number(fd.get("id")), slotFrom(fd));
  refresh();
  return res.ok ? { ok: "ההזמנה עודכנה ✔" } : { error: res.error };
}

export async function cancelReservationAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const teacher = await getTeacher();
  if (!teacher) return { error: "פג תוקף ההתחברות. התחברו מחדש." };
  const res = await cancelBreakReservation({ teacherId: teacher.id }, Number(fd.get("id")));
  refresh();
  return res.ok ? { ok: "ההזמנה בוטלה" } : { error: res.error };
}
