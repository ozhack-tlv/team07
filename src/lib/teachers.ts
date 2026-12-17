import "server-only";
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";

// Teacher accounts: email + password (scrypt hash in the database) and a signed, httpOnly session cookie.
// Accounts are created only by the admin, so students cannot sign up or reach teacher features.

const COOKIE = "oz_teacher";
const SESSION_SECONDS = 60 * 60 * 12;
const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export type Teacher = { id: number; name: string; email: string; active: boolean; created_at: string };

export const MIN_PASSWORD = 6;

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string) {
  const [kind, saltHex, keyHex] = stored.split("$");
  if (kind !== "scrypt" || !saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = await scryptAsync(password, Buffer.from(saltHex, "hex"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

const secret = () => {
  const s = process.env.NEON_AUTH_COOKIE_SECRET || process.env.DATABASE_URL;
  if (!s) throw new Error("Missing server secret for sessions");
  return s;
};

// The signature covers the password hash, so resetting a password signs that teacher out everywhere.
const sign = (id: number, exp: number, passwordHash: string) =>
  createHmac("sha256", secret()).update(`${id}.${exp}.${passwordHash}`).digest("hex");

const toTeacher = (r: Record<string, unknown>): Teacher => ({
  id: Number(r.id), name: String(r.name), email: String(r.email), active: Boolean(r.active), created_at: String(r.created_at),
});

export async function startTeacherSession(teacherId: number) {
  const rows = await sql`select password_hash from teachers where id = ${teacherId} and active`;
  if (!rows.length) return;
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  (await cookies()).set(COOKIE, `${teacherId}.${exp}.${sign(teacherId, exp, String(rows[0].password_hash))}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_SECONDS,
  });
}

export async function endTeacherSession() {
  (await cookies()).delete(COOKIE);
}

// The signed-in teacher, or null. Re-checks the database on every call, so a deactivated account loses access at once.
export async function getTeacher(): Promise<Teacher | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  const [idStr, expStr, sig] = raw?.split(".") ?? [];
  const id = Number(idStr), exp = Number(expStr);
  if (!Number.isInteger(id) || !Number.isInteger(exp) || !sig || exp < Date.now() / 1000) return null;
  const rows = await sql`select id, name, email, active, created_at, password_hash from teachers where id = ${id} and active`;
  if (!rows.length) return null;
  const good = Buffer.from(sign(id, exp, String(rows[0].password_hash)), "hex");
  const given = Buffer.from(sig, "hex");
  if (good.length !== given.length || !timingSafeEqual(good, given)) return null;
  return toTeacher(rows[0]);
}

const DUMMY_HASH = `scrypt$${"00".repeat(16)}$${"00".repeat(64)}`;

export async function checkTeacherLogin(email: string, password: string): Promise<Teacher | null> {
  const rows = await sql`select id, name, email, active, created_at, password_hash from teachers where lower(email) = ${email.trim().toLowerCase()}`;
  const row = rows[0];
  // Always do one hash comparison, so response time does not reveal whether the email exists.
  const ok = await verifyPassword(password, row ? String(row.password_hash) : DUMMY_HASH);
  return row && ok && row.active ? toTeacher(row) : null;
}

// ---------- admin: manage teacher accounts ----------

export async function listTeachers(): Promise<Teacher[]> {
  const rows = await sql`select id, name, email, active, created_at from teachers order by active desc, name`;
  return rows.map(toTeacher);
}

export async function createTeacher(input: { name: string; email: string; password: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const name = input.name.trim(), email = input.email.trim().toLowerCase();
  if (name.length < 2) return { ok: false, error: "נא למלא שם מלא" };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, error: "כתובת האימייל לא תקינה" };
  if (input.password.length < MIN_PASSWORD) return { ok: false, error: `הסיסמה חייבת להכיל לפחות ${MIN_PASSWORD} תווים` };
  try {
    await sql`insert into teachers (name, email, password_hash) values (${name}, ${email}, ${await hashPassword(input.password)})`;
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { ok: false, error: "כבר קיים מורה עם האימייל הזה" };
    throw e;
  }
  return { ok: true };
}

export async function resetTeacherPassword(id: number, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (password.length < MIN_PASSWORD) return { ok: false, error: `הסיסמה חייבת להכיל לפחות ${MIN_PASSWORD} תווים` };
  await sql`update teachers set password_hash = ${await hashPassword(password)} where id = ${id}`;
  return { ok: true };
}

export async function setTeacherActive(id: number, active: boolean) {
  await sql`update teachers set active = ${active} where id = ${id}`;
}
