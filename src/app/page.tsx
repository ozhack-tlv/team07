import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { FacilityCard } from "@/components/Facility";
import { FACILITY_TYPES, TYPE_KEYS, isFacilityType } from "@/lib/constants";
import { listFacilities } from "@/lib/data";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main>
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute -start-24 top-10 size-96 rounded-full bg-brand/40 blur-3xl" />
        <div className="absolute -end-20 -top-20 size-96 rounded-full bg-accent/25 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <p className="rise mb-4 w-fit rounded-full bg-white/10 px-4 py-1.5 text-sm">🏫 בית הספר עמוס עוז · תל אביב</p>
          <h1 className="rise max-w-3xl text-4xl font-extrabold leading-[1.15] sm:text-6xl">
            מגרשים, אולמות וכיתות <span className="text-accent">להשכרה</span>, בקליק.
          </h1>
          <p className="rise mt-5 max-w-xl text-lg text-white/75">
            בדקו זמינות ביומן, חשבו מחיר מיידית ושלחו בקשת הזמנה. אישור מהיר מהנהלת בית הספר.
          </p>
          <div className="rise mt-8 flex flex-wrap gap-3">
            <Link href="#facilities" className="rounded-xl bg-accent px-6 py-3 font-bold text-navy transition hover:brightness-110">
              לצפייה במתקנים
            </Link>
            <Link href="/my-bookings" className="rounded-xl bg-white/10 px-6 py-3 font-bold transition hover:bg-white/20">
              ההזמנות שלי
            </Link>
          </div>
          <div className="mt-12 grid max-w-xl grid-cols-3 gap-4 text-center">
            {[["10+", "מתקנים"], ["₪40", "החל מ-/שעה"], ["20%", "הנחה על 6+ שעות"]].map(([n, l]) => (
              <div key={l} className="rounded-2xl bg-white/10 px-3 py-4">
                <div className="text-2xl font-extrabold">{n}</div>
                <div className="text-xs text-white/70">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="facilities" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-12">
        <h2 className="mb-6 text-3xl font-extrabold">המתקנים שלנו</h2>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-navy/5" />}>
          <Browse searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}

async function Browse({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  await connection();
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k]) ?? "";
  const type = one("type");
  const q = one("q");
  const maxPrice = Number(one("maxPrice")) || undefined;
  const minCapacity = Number(one("minCapacity")) || undefined;
  const facilities = await listFacilities({ q, type: isFacilityType(type) ? type : undefined, maxPrice, minCapacity });
  const hasFilters = Boolean(q || type || maxPrice || minCapacity);
  const field = "w-full rounded-xl border-0 bg-white px-4 py-2.5 ring-1 ring-navy/15 focus:ring-2 focus:ring-brand focus:outline-none";

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2">
        {[["", "הכול", "✨"], ...TYPE_KEYS.map((k) => [k, FACILITY_TYPES[k].label, FACILITY_TYPES[k].emoji])].map(([k, label, emoji]) => (
          <Link
            key={k}
            href={{ pathname: "/", query: { ...(k ? { type: k } : {}), ...(q ? { q } : {}), ...(maxPrice ? { maxPrice } : {}), ...(minCapacity ? { minCapacity } : {}) }, hash: "facilities" }}
            className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${
              type === k ? "bg-navy text-white ring-navy" : "bg-white ring-navy/15 hover:ring-navy/40"
            }`}
          >
            {emoji} {label}
          </Link>
        ))}
      </div>

      <form action="/" className="mb-8 grid gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/10 sm:grid-cols-[2fr_1fr_1fr_auto]">
        {type && <input type="hidden" name="type" value={type} />}
        <input name="q" defaultValue={q} placeholder="🔎 חיפוש לפי שם או תיאור" className={field} />
        <input name="maxPrice" type="number" min={0} defaultValue={maxPrice} placeholder="מחיר מקסימלי לשעה" className={field} />
        <input name="minCapacity" type="number" min={0} defaultValue={minCapacity} placeholder="קיבולת מינימלית" className={field} />
        <div className="flex gap-2">
          <button className="rounded-xl bg-brand px-6 py-2.5 font-bold text-white transition hover:bg-brand-dark">סינון</button>
          {hasFilters && (
            <Link href="/#facilities" className="grid place-items-center rounded-xl px-3 text-sm text-navy/60 hover:bg-navy/5">
              ניקוי
            </Link>
          )}
        </div>
      </form>

      {facilities.length === 0 ? (
        <div className="rounded-2xl bg-white py-16 text-center ring-1 ring-navy/10">
          <p className="text-5xl">🔍</p>
          <p className="mt-3 text-lg font-bold">לא נמצאו מתקנים מתאימים</p>
          <p className="text-navy/60">נסו לשנות את הסינון</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((f, i) => (
            <FacilityCard key={f.id} f={f} index={i} />
          ))}
        </div>
      )}
    </>
  );
}
