import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ClassroomsCard, FacilityArt, FacilityCard } from "@/components/Facility";
import { CATEGORIES, CATEGORY_KEYS, isCategory } from "@/lib/constants";
import { availabilityToday, listFacilities } from "@/lib/data";
import { listEquipment } from "@/lib/lending";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main>
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute -start-24 top-10 size-96 rounded-full bg-brand/40 blur-3xl" />
        <div className="absolute -end-20 -top-20 size-96 rounded-full bg-accent/25 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <p className="rise mb-4 w-fit rounded-full bg-white/10 px-4 py-1.5 text-sm">🏫 בית הספר עמוס עוז · תל אביב</p>
          <h1 className="rise max-w-3xl text-4xl font-extrabold leading-[1.15] sm:text-6xl">
            ציוד, מגרשים ואולמות: <span className="text-accent">השאלה, שימוש חופשי והשכרה</span>.
          </h1>
          <p className="rise mt-5 max-w-xl text-lg text-white/75">
            שלושה שירותים נפרדים: תלמידים שואלים ציוד בהפסקות, משתמשים במגרשים בחינם בהפסקות, וגורמים חיצוניים שוכרים מתקנים בתשלום.
          </p>
          <div className="rise mt-8 flex flex-wrap gap-3">
            <Link href="#services" className="rounded-xl bg-accent px-6 py-3 font-bold text-navy transition hover:brightness-110">
              מה אתם צריכים?
            </Link>
          </div>
          <div className="mt-12 grid max-w-xl grid-cols-3 gap-4 text-center">
            {[["3", "הפסקות ביום"], ["₪0", "ציוד ומגרשים בהפסקות"], ["20%", "הנחה על 6+ שעות"]].map(([n, l]) => (
              <div key={l} className="rounded-2xl bg-white/10 px-3 py-4">
                <div className="text-2xl font-extrabold">{n}</div>
                <div className="text-xs text-white/70">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="services" className="mx-auto max-w-6xl scroll-mt-16 px-5 pt-12">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            ["/equipment", "🎒", "השאלת ציוד", "לתלמידים · חינם", "שואלים כדורים וציוד לזמן ההפסקה ומחזירים בסופה. נדרשת תעודת זהות.", "bg-amber-50 ring-amber-200 hover:ring-amber-400", "text-amber-800 bg-amber-100"],
            ["/courts/breaks", "🏟️", "מגרשים בהפסקות", "המורים שומרים · התלמידים צופים", "לוח שבועי של המגרשים בשלוש ההפסקות היומיות. מורים נכנסים עם חשבון אישי ושומרים מגרש בלי חפיפות.", "bg-emerald-50 ring-emerald-200 hover:ring-emerald-400", "text-emerald-800 bg-emerald-100"],
            ["/courts/rent", "💳", "השכרת מגרשים בתשלום", "לגורמים חיצוניים · מחוץ להפסקות", "בוחרים תאריך ושעות, שולחים בקשה, וההנהלה מאשרת. מחיר לפי משך ההשכרה.", "bg-indigo-50 ring-indigo-200 hover:ring-indigo-400", "text-indigo-800 bg-indigo-100"],
          ].map(([href, icon, title, tag, text, card, chip]) => (
            <Link key={href} href={href} className={`rise group rounded-3xl p-6 ring-1 transition hover:-translate-y-1 hover:shadow-xl ${card}`}>
              <div className="text-5xl transition group-hover:scale-110">{icon}</div>
              <span className={`mt-4 inline-block rounded-full px-3 py-1 text-xs font-bold ${chip}`}>{tag}</span>
              <h2 className="mt-2 text-2xl font-extrabold">{title}</h2>
              <p className="mt-2 text-navy/70">{text}</p>
              <p className="mt-4 font-bold">להמשך ←</p>
            </Link>
          ))}
        </div>
      </section>

      <section id="facilities" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-12">
        <h2 className="mb-6 text-3xl font-extrabold">מתקנים להשכרה בתשלום וציוד להשאלה</h2>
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
  const cat = isCategory(one("cat")) ? (one("cat") as keyof typeof CATEGORIES) : "";
  const q = one("q");
  const maxPrice = Number(one("maxPrice")) || undefined;
  const minCapacity = Number(one("minCapacity")) || undefined;
  const isEquipment = cat === "equipment";
  const facilities = isEquipment ? [] : await listFacilities({ q, types: cat ? [...CATEGORIES[cat].types] : undefined, maxPrice, minCapacity });
  const status = await availabilityToday(facilities);
  const classrooms = facilities.filter((f) => f.type === "classroom");
  const equipment = isEquipment || !cat ? await listEquipment() : [];
  const hasFilters = Boolean(q || cat || maxPrice || minCapacity);
  const field = "w-full rounded-xl border-0 bg-white px-4 py-2.5 ring-1 ring-navy/15 focus:ring-2 focus:ring-brand focus:outline-none";
  const keep = { ...(q ? { q } : {}), ...(maxPrice ? { maxPrice } : {}), ...(minCapacity ? { minCapacity } : {}) };

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2">
        {[["", "הכול", "✨"], ...CATEGORY_KEYS.map((k) => [k, CATEGORIES[k].label, CATEGORIES[k].emoji])].map(([k, label, emoji]) => (
          <Link
            key={k}
            href={{ pathname: "/", query: { ...(k ? { cat: k } : {}), ...keep }, hash: "facilities" }}
            className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${
              cat === k ? "bg-navy text-white ring-navy" : "bg-white ring-navy/15 hover:ring-navy/40"
            }`}
          >
            {emoji} {label}
          </Link>
        ))}
      </div>

      {!isEquipment && (
        <form action="/" className="mb-8 grid gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-navy/10 sm:grid-cols-[2fr_1fr_1fr_auto]">
          {cat && <input type="hidden" name="cat" value={cat} />}
          <input name="q" defaultValue={q} placeholder="🔎 חיפוש לפי שם או תיאור" className={field} />
          <input name="maxPrice" type="number" min={0} defaultValue={maxPrice} placeholder="מחיר מקסימלי לשעה" className={field} />
          <input name="minCapacity" type="number" min={0} defaultValue={minCapacity} placeholder="קיבולת מינימלית" className={field} />
          <div className="flex gap-2">
            <button className="rounded-xl bg-brand px-6 py-2.5 font-bold text-white transition hover:bg-brand-dark">סינון</button>
            {hasFilters && <Link href="/#facilities" className="grid place-items-center rounded-xl px-3 text-sm text-navy/60 hover:bg-navy/5">ניקוי</Link>}
          </div>
        </form>
      )}

      {!isEquipment && (facilities.length === 0 ? (
        <div className="rounded-2xl bg-white py-16 text-center ring-1 ring-navy/10">
          <p className="text-5xl">🔍</p>
          <p className="mt-3 text-lg font-bold">לא נמצאו מתקנים מתאימים</p>
          <p className="text-navy/60">נסו לשנות את הסינון</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((f, i) => {
            if (f.type !== "classroom") return <FacilityCard key={f.id} f={f} index={i} status={status.get(Number(f.id))} />;
            // All classrooms collapse into one card (at the position of the first one) that opens /classrooms.
            if (f.id !== classrooms[0].id) return null;
            return <ClassroomsCard key="classrooms" rooms={classrooms} index={i} openCount={classrooms.filter((c) => status.get(Number(c.id)) === "open").length} />;
          })}
        </div>
      ))}

      {equipment.length > 0 && (
        <section className={isEquipment ? "" : "mt-14"}>
          <h2 className="mb-1 text-2xl font-extrabold">🎒 ציוד ספורט להשאלה</h2>
          <p className="mb-5 text-navy/65">השאלה בלבד, חינם, בזמן הפסקות ובתעודת זהות. <Link href="/equipment" className="font-bold text-amber-700 underline">למסך ההשאלה</Link></p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {equipment.map((e) => (
              <Link key={e.id} href="/equipment" className="group overflow-hidden rounded-2xl bg-amber-50 ring-1 ring-amber-200 transition hover:-translate-y-1 hover:shadow-lg">
                {e.image_id ? (
                  <FacilityArt type="court" imageId={e.image_id} alt={e.image_alt} label={e.name} className="h-28 w-full" />
                ) : (
                  <div className="grid h-28 place-items-center bg-gradient-to-br from-amber-300 to-amber-500 text-5xl" role="img" aria-label={`${e.name}: תמונה תתווסף בקרוב`}>🎒</div>
                )}
                <div className="p-4">
                  <div className="font-bold">{e.name}</div>
                  <div className="mt-1 text-sm text-navy/70">{e.quantity === 0 ? "כמות טרם הוגדרה" : `${e.available} מתוך ${e.quantity} פנויים`}</div>
                  <span className="mt-2 inline-block rounded-full bg-amber-200 px-2.5 py-0.5 text-xs font-bold text-amber-900">השאלה · לא השכרה</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
