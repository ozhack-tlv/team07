"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { addEquipmentItem, cancelBreakReservation, reserveBreakCourt, returnBatch, returnLoan, setBreakFree, setEquipmentActive, setEquipmentQuantity } from "@/lib/lending";

async function guard() {
  if (!(await isAdmin())) redirect("/admin");
}

export async function returnLoanAction(fd: FormData) {
  await guard();
  await returnLoan(Number(fd.get("id")));
  revalidatePath("/admin/equipment");
  revalidatePath("/equipment");
}

export async function returnBatchAction(fd: FormData) {
  await guard();
  await returnBatch(String(fd.get("batch")));
  revalidatePath("/admin/equipment");
  revalidatePath("/equipment");
}

export async function addItemAction(fd: FormData) {
  await guard();
  const name = String(fd.get("name") ?? "").trim().slice(0, 80);
  if (!name) return;
  await addEquipmentItem(name, String(fd.get("category") ?? "").trim().slice(0, 40), Number(fd.get("quantity")) || 0);
  revalidatePath("/admin/equipment");
  revalidatePath("/equipment");
}

export async function toggleItemAction(fd: FormData) {
  await guard();
  await setEquipmentActive(Number(fd.get("id")), fd.get("active") === "true");
  revalidatePath("/admin/equipment");
  revalidatePath("/equipment");
}

function refreshBreaks() {
  revalidatePath("/admin/breaks");
  revalidatePath("/courts/breaks");
  revalidatePath("/teachers");
}

export async function cancelReservationAction(fd: FormData) {
  await guard();
  await cancelBreakReservation({ admin: true }, Number(fd.get("id")));
  refreshBreaks();
}

export type AdminFormState = { error?: string; ok?: string } | null;

// Admin books a court on behalf of a teacher (same rules and the same double-booking guard as teachers).
export async function adminReserveAction(_prev: AdminFormState, fd: FormData): Promise<AdminFormState> {
  await guard();
  const res = await reserveBreakCourt(Number(fd.get("teacherId")), {
    facilityId: Number(fd.get("facilityId")),
    date: String(fd.get("date") ?? ""),
    breakNo: Number(fd.get("breakNo")),
    note: String(fd.get("note") ?? "").slice(0, 120),
  });
  refreshBreaks();
  return res.ok ? { ok: "ההזמנה נוספה" } : { error: res.error };
}

export async function toggleBreakFreeAction(fd: FormData) {
  await guard();
  await setBreakFree(Number(fd.get("id")), fd.get("value") === "true");
  refreshBreaks();
}

export async function setQuantityAction(fd: FormData) {
  await guard();
  await setEquipmentQuantity(Number(fd.get("id")), Math.max(0, Math.floor(Number(fd.get("quantity")) || 0)));
  revalidatePath("/admin/equipment");
  revalidatePath("/equipment");
  revalidatePath("/");
}
