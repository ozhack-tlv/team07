"use server";

import { revalidatePath } from "next/cache";
import { borrowEquipment } from "@/lib/lending";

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
