"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { adminToken, checkAdminCode, isAdmin } from "@/lib/admin-auth";
import { addBlock, deleteFacility, removeBlock, saveFacility, setBookingStatus } from "@/lib/data";
import { isFacilityType, splitList, type BookingStatus } from "@/lib/constants";

async function guard() {
  if (!(await isAdmin())) redirect("/admin");
}

export async function adminLogin(_p: { error?: string } | null, fd: FormData) {
  if (!checkAdminCode(String(fd.get("code") ?? ""))) return { error: "קוד שגוי" };
  (await cookies()).set("oz_admin", adminToken(), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 12 });
  redirect("/admin");
}

export async function adminLogout() {
  (await cookies()).delete("oz_admin");
  redirect("/admin");
}

export async function updateBookingStatus(fd: FormData) {
  await guard();
  const status = String(fd.get("status")) as BookingStatus;
  if (!["approved", "rejected", "cancelled", "pending"].includes(status)) return;
  const res = await setBookingStatus(Number(fd.get("id")), status, String(fd.get("note") ?? "").slice(0, 300));
  if (!res.ok && res.error) redirect(`/admin?error=${encodeURIComponent(res.error)}`);
  revalidatePath("/admin");
  revalidatePath("/facilities/[id]", "page");
}

export async function saveFacilityAction(fd: FormData) {
  await guard();
  const type = String(fd.get("type"));
  const name = String(fd.get("name") ?? "").trim();
  if (!isFacilityType(type) || !name) return;
  const open = Math.min(23, Math.max(0, Number(fd.get("open_hour")) || 8));
  const close = Math.min(24, Math.max(open + 1, Number(fd.get("close_hour")) || 22));
  const id = Number(fd.get("id")) || null;
  // Empty capacity / price means "not configured" (stored as null, never invented).
  const optionalInt = (k: string) => {
    const raw = String(fd.get(k) ?? "").trim();
    return raw === "" || !Number.isFinite(Number(raw)) ? null : Math.max(0, Math.floor(Number(raw)));
  };
  const loc = String(fd.get("location") ?? "");
  await saveFacility(
    id,
    {
      name: name.slice(0, 100),
      type,
      description: String(fd.get("description") ?? "").slice(0, 600),
      capacity: optionalInt("capacity"),
      price_per_hour: optionalInt("price_per_hour"),
      open_hour: open,
      close_hour: close,
      equipment: String(fd.get("equipment") ?? "").slice(0, 300),
      location: loc === "indoor" || loc === "outdoor" ? loc : null,
      activities: splitList(String(fd.get("activities") ?? "")).slice(0, 8).join(",").slice(0, 200),
    },
    fd.get("active") === "on" || !id,
    Number(fd.get("units")) || 1,
  );
  revalidatePath("/", "layout");
  redirect("/admin/facilities");
}

export async function deleteFacilityAction(fd: FormData) {
  await guard();
  await deleteFacility(Number(fd.get("id")));
  revalidatePath("/", "layout");
}

export async function addBlockAction(fd: FormData) {
  await guard();
  const date = String(fd.get("date") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  await addBlock(Number(fd.get("facility_id")) || null, date, String(fd.get("reason") ?? "").slice(0, 200));
  revalidatePath("/admin/blocks");
  revalidatePath("/facilities/[id]", "page");
}

export async function removeBlockAction(fd: FormData) {
  await guard();
  await removeBlock(Number(fd.get("id")));
  revalidatePath("/admin/blocks");
  revalidatePath("/facilities/[id]", "page");
}
