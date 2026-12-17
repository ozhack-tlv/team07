"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cancelBooking, createBooking } from "@/lib/data";

export type BookingState = { error?: string } | null;

export async function submitBooking(_prev: BookingState, fd: FormData): Promise<BookingState> {
  const s = (k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);
  const name = s("name", 80);
  const email = s("email", 120).toLowerCase();
  const phone = s("phone", 30);
  if (name.length < 2) return { error: "נא למלא שם מלא" };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "כתובת האימייל לא תקינה" };
  if (!/^[0-9+\-\s()]{7,}$/.test(phone)) return { error: "מספר הטלפון לא תקין" };
  const start = Number(fd.get("start"));
  const end = Number(fd.get("end"));
  if (!Number.isInteger(start) || !Number.isInteger(end)) return { error: "נא לבחור תאריך ושעות" };

  const res = await createBooking({
    facilityId: Number(fd.get("facilityId")),
    name, email, phone,
    purpose: s("purpose", 300),
    activity: s("activity", 40),
    date: s("date", 10),
    start, end,
  });
  if (!res.ok) return { error: res.error };

  (await cookies()).set("oz_email", email, { maxAge: 60 * 60 * 24 * 90, path: "/", sameSite: "lax" });
  revalidatePath("/facilities/[id]", "page");
  redirect(`/my-bookings?new=${res.id}`);
}

export async function lookupBookings(fd: FormData) {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return;
  (await cookies()).set("oz_email", email, { maxAge: 60 * 60 * 24 * 90, path: "/", sameSite: "lax" });
  redirect("/my-bookings");
}

export async function signOutCustomer() {
  (await cookies()).delete("oz_email");
  redirect("/my-bookings");
}

export async function cancelMyBooking(fd: FormData) {
  const email = (await cookies()).get("oz_email")?.value;
  if (!email) return;
  await cancelBooking(Number(fd.get("id")), email);
  revalidatePath("/my-bookings");
  revalidatePath("/facilities/[id]", "page");
}
