import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "OzSpace | השכרת מתקנים בבית הספר עמוס עוז",
  description: "השכרת כיתות, מגרשים, אולמות וציוד ספורט של בית הספר עמוס עוז. בדקו זמינות והזמינו אונליין.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="sticky top-0 z-30 border-b border-navy/10 bg-sand/85 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-3">
            <Link href="/" aria-label="OzSpace - דף הבית" className="flex items-center">
              {/* mix-blend-multiply lets the logo's white background blend into the header color */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.jpg" alt="OzSpace" width={643} height={375} className="h-12 w-auto mix-blend-multiply sm:h-14" />
            </Link>
            <nav className="flex flex-wrap items-center gap-1 text-xs font-medium sm:text-sm">
              <Link href="/equipment" className="rounded-lg px-2.5 py-2 text-amber-800 hover:bg-amber-100">🎒 השאלת ציוד</Link>
              <Link href="/courts/breaks" className="rounded-lg px-2.5 py-2 text-emerald-800 hover:bg-emerald-100">🏟️ מגרשים בהפסקות</Link>
              <Link href="/teachers" className="rounded-lg px-2.5 py-2 text-emerald-800 hover:bg-emerald-100">🧑‍🏫 אזור מורים</Link>
              <Link href="/courts/rent" className="rounded-lg px-2.5 py-2 text-indigo-800 hover:bg-indigo-100">💳 השכרת מגרשים</Link>
              <Link href="/#facilities" className="rounded-lg px-2.5 py-2 hover:bg-navy/5">כיתות ואולמות</Link>
              <Link href="/my-bookings" className="rounded-lg px-2.5 py-2 hover:bg-navy/5">ההזמנות שלי</Link>
              <Link href="/admin" className="rounded-lg bg-navy px-2.5 py-2 text-white hover:bg-navy/85">ניהול</Link>
            </nav>
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-navy/10 py-8 text-center text-sm text-navy/60">
          OzSpace · השכרת מתקנים בבית הספר עמוס עוז, תל אביב
        </footer>
      </body>
    </html>
  );
}
