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
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
            <Link href="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
              <span className="grid size-9 place-items-center rounded-xl bg-brand text-white">O</span>
              <span dir="ltr">
                Oz<span className="text-brand">Space</span>
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm font-medium sm:gap-2">
              <Link href="/#facilities" className="rounded-lg px-3 py-2 hover:bg-navy/5">מתקנים</Link>
              <Link href="/my-bookings" className="rounded-lg px-3 py-2 hover:bg-navy/5">ההזמנות שלי</Link>
              <Link href="/admin" className="rounded-lg bg-navy px-3 py-2 text-white hover:bg-navy/85">ניהול</Link>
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
