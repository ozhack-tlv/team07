import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { FacilityArt } from "@/components/Facility";
import { Gallery } from "@/components/Gallery";
import { CATEGORIES, FACILITY_TYPES, LOCATIONS, categoryOf, formatHour, formatPrice, priceFor, splitList, todayIL } from "@/lib/constants";
import { getAvailability, getFacility } from "@/lib/data";
import { listMedia } from "@/lib/media";
import { BookingWidget } from "./BookingWidget";

export default function FacilityPage({ params }: PageProps<"/facilities/[id]">) {
  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <Link href="/#facilities" className="mb-4 inline-block text-sm font-medium text-navy/60 hover:text-navy">
        → חזרה לכל המתקנים
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-navy/5" />}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}

async function Content({ params }: { params: PageProps<"/facilities/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const f = await getFacility(Number(id));
  if (!f || !f.active) notFound();
  const [availability, images] = await Promise.all([getAvailability(f.id), listMedia("facility", Number(f.id))]);
  const t = FACILITY_TYPES[f.type];
  const cat = CATEGORIES[categoryOf(f.type)];
  const isCourt = f.type === "court";
  const items = splitList(f.equipment);
  const activities = splitList(f.activities);
  const price = f.price_per_hour;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
      <div className="space-y-6">
        {images.length > 0 ? (
          <Gallery images={images.map((m) => ({ id: m.id, alt: m.alt }))} fallbackAlt={f.name} />
        ) : (
          <FacilityArt type={f.type} label={f.name} className="h-64 w-full rounded-3xl sm:h-80" />
        )}
        <div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-navy/5 px-3 py-1 text-xs font-semibold">{cat.emoji} {cat.label}</span>
            <span className="rounded-full bg-navy/5 px-3 py-1 text-xs font-semibold">{t.label}</span>
            {f.location && <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">{LOCATIONS[f.location]}</span>}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{f.name}</h1>
          <p className="mt-3 text-lg leading-relaxed text-navy/70">{f.description}</p>
          {activities.length > 0 && (
            <p className="mt-3 text-sm font-semibold">
              פעילויות נתמכות: {activities.map((a) => <span key={a} className="me-2 rounded-full bg-brand/10 px-3 py-1 text-brand-dark">{a}</span>)}
              {activities.length > 1 && <span className="block pt-2 font-normal text-navy/60">זה מגרש פיזי אחד: הזמנה לאחת הפעילויות חוסמת את כל המגרש, ולא ניתן לקיים אותן במקביל.</span>}
            </p>
          )}
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <Stat icon="💰" value={price != null ? formatPrice(price) : "יוגדר"} label="לשעה" />
          <Stat icon="👥" value={f.capacity != null ? String(f.capacity) : "לא הוגדר"} label="קיבולת" />
          <Stat icon="🕒" value={`${formatHour(f.open_hour)}–${formatHour(f.close_hour)}`} label="שעות פעילות" />
        </div>
        {items.length > 0 && (
          <div>
            <h2 className="mb-3 text-lg font-bold">ציוד ומתקנים</h2>
            <div className="flex flex-wrap gap-2">
              {items.map((e) => <span key={e} className="rounded-full bg-white px-3 py-1.5 text-sm ring-1 ring-navy/10">✓ {e}</span>)}
            </div>
          </div>
        )}
        <div className="rounded-2xl bg-indigo-50 p-4 text-sm text-indigo-900 ring-1 ring-indigo-200">
          💳 <b>השכרה בתשלום</b> לגורמים חיצוניים, באישור ההנהלה.
          {isCourt && <> מחוץ לשעות ההפסקות בלבד. תלמידים משתמשים במגרש <Link href="/courts/breaks" className="font-bold underline">בחינם בהפסקות</Link>.</>}
        </div>
        {price != null ? (
          <div className="rounded-2xl bg-brand/10 p-5 text-sm">
            <h2 className="mb-2 font-bold text-brand-dark">💡 מחיר דינמי: ככל שמזמינים יותר, משלמים פחות</h2>
            <ul className="space-y-1 text-navy/75">
              <li>1–2 שעות: {formatPrice(priceFor(price, 2).total!)} ל-2 שעות</li>
              <li>3–5 שעות: 10% הנחה (למשל 3 שעות: {formatPrice(priceFor(price, 3).total!)})</li>
              <li>6 שעות ומעלה: 20% הנחה (למשל 6 שעות: {formatPrice(priceFor(price, 6).total!)})</li>
            </ul>
          </div>
        ) : (
          <div className="rounded-2xl bg-navy/5 p-4 text-sm text-navy/70">המחיר למתקן הזה טרם הוגדר. אפשר לשלוח בקשה, וההנהלה תחזור עם הצעת מחיר.</div>
        )}
      </div>
      <BookingWidget isCourt={isCourt} facility={f} availability={availability} today={todayIL()} />
    </div>
  );
}

function Stat({ icon, value, label }: { icon: string; value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-navy/10">
      <div className="text-xl">{icon}</div>
      <div className="mt-1 text-lg font-extrabold">{value}</div>
      <div className="text-xs text-navy/60">{label}</div>
    </div>
  );
}
