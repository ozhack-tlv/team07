"use server";

import { revalidatePath } from "next/cache";
import { borrowEquipment, reserveBreakCourt } from "@/lib/lending";

export type BorrowState = { error?: string; success?: { items: string[]; breakNo: number; dueTime: string } } | null;

export async function borrowAction(_prev: BorrowState, fd: FormData): Promise<BorrowState> {
  const res = await borrowEquipment({
    items: fd.getAll("item").map((v) => { const [id, qty] = String(v).split(":").map(Number); return { itemId: id, qty }; }),
    name: String(fd.get("name") ?? "").slice(0, 80),
    idNumber: String(fd.get("idNumber") ?? "").replace(/\D/g, ""),
    className: String(fd.get("className") ?? "").slice(0, 20),
  });
  revalidatePath("/equipment");
  revalidatePath("/admin/equipment");
  if (!res.ok) return { error: res.error };
  return { success: { items: res.items, breakNo: res.breakNo, dueTime: res.dueTime } };
}

export type ReserveState = { error?: string; ok?: string } | null;

export async function reserveCourtAction(_prev: ReserveState, fd: FormData): Promise<ReserveState> {
  const res = await reserveBreakCourt({
    facilityId: Number(fd.get("facilityId")),
    date: String(fd.get("date") ?? ""),
    breakNo: Number(fd.get("breakNo")),
    name: String(fd.get("name") ?? "").slice(0, 80),
    className: String(fd.get("className") ?? "").slice(0, 20),
  });
  revalidatePath("/courts/breaks");
  revalidatePath("/admin/breaks");
  return res.ok ? { ok: "המגרש שמור עבורכם! 🎉" } : { error: res.error };
}
