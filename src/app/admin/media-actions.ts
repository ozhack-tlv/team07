"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { deleteImage, saveImage, setImageAlt, setMainImage, type OwnerKind } from "@/lib/media";

export type UploadState = { error?: string; ok?: string } | null;

async function guard() {
  if (!(await isAdmin())) redirect("/admin");
}

function refresh() {
  revalidatePath("/", "layout");
}

export async function uploadImagesAction(_prev: UploadState, fd: FormData): Promise<UploadState> {
  await guard();
  const kind = String(fd.get("kind")) === "equipment" ? "equipment" : ("facility" as OwnerKind);
  const ownerId = Number(fd.get("ownerId"));
  const alt = String(fd.get("alt") ?? "").trim().slice(0, 200);
  const files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (!Number.isInteger(ownerId)) return { error: "מתקן לא תקין" };
  if (files.length === 0) return { error: "לא נבחרה תמונה" };
  for (const file of files) {
    const res = await saveImage(kind, ownerId, Buffer.from(await file.arrayBuffer()), alt);
    if (!res.ok) return { error: `${file.name}: ${res.error}` };
  }
  refresh();
  return { ok: `${files.length} תמונות נשמרו` };
}

export async function setMainImageAction(fd: FormData) {
  await guard();
  await setMainImage(Number(fd.get("id")));
  refresh();
}

export async function deleteImageAction(fd: FormData) {
  await guard();
  await deleteImage(Number(fd.get("id")));
  refresh();
}

export async function updateAltAction(fd: FormData) {
  await guard();
  await setImageAlt(Number(fd.get("id")), String(fd.get("alt") ?? "").trim().slice(0, 200));
  refresh();
}
