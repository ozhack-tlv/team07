import Link from "next/link";
import { connection } from "next/server";
import { adminLogout } from "./actions";
import { isAdmin } from "@/lib/admin-auth";
import { LoginForm } from "./LoginForm";

const TABS = [
  ["/admin", "💳 הזמנות בתשלום"],
  ["/admin/equipment", "🎒 השאלות ציוד"],
  ["/admin/breaks", "🏟️ מגרשים בהפסקות"],
  ["/admin/teachers", "🧑‍🏫 מורים"],
  ["/admin/facilities", "🏟️ מתקנים"],
  ["/admin/blocks", "⛔ חסימת תאריכים"],
] as const;

// Wraps every admin page: shows the login form unless the admin cookie is valid.
export async function AdminShell({ current, children }: { current: string; children: () => React.ReactNode | Promise<React.ReactNode> }) {
  await connection();
  if (!(await isAdmin())) return <LoginForm />;
  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-2">
          {TABS.map(([href, label]) => (
            <Link key={href} href={href} className={`rounded-xl px-4 py-2 text-sm font-bold ring-1 ${current === href ? "bg-navy text-white ring-navy" : "bg-white ring-navy/15 hover:ring-navy/40"}`}>
              {label}
            </Link>
          ))}
        </nav>
        <form action={adminLogout}><button className="text-sm text-navy/60 underline">התנתקות</button></form>
      </div>
      {await children()}
    </div>
  );
}
