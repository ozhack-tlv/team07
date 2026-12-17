import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";

// Demo admin gate (no accounts). Set ADMIN_CODE in the environment to change the code.
const code = () => process.env.ADMIN_CODE || "ozadmin";
const token = () => createHash("sha256").update(`ozspace:${code()}`).digest("hex");

export const checkAdminCode = (input: string) => input === code();
export const adminToken = token;

export async function isAdmin() {
  return (await cookies()).get("oz_admin")?.value === token();
}
