import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Gallery } from "@/components/Gallery";
import { Stat } from "@/components/Facility";
import { BookingWidget } from "@/app/facilities/[id]/BookingWidget";
import { formatHour, formatPrice, priceFor, splitList, todayIL, type Facility } from "@/lib/constants";
import { availabilityToday, getAvailability, listFacilities } from "@/lib/data";
import { listMedia } from "@/lib/media";

export const metadata: Metadata = { title: "כיתות לימוד | OzSpace" };

export default function ClassroomsPage({ searchParams }: PageProps<"/classrooms">) {
  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <Link href="/#facilities" className="mb-4 inline-block text-sm font-medium text-navy/60 hover:text-navy">
        → חזרה לכל המתקנים
      </Link>
      <span className="block"><span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800">🎓 כיתות לימוד</span></span>
      <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">הזמנת כיתה</h1>
      <p className="mt-2 mb-6 max-w-2xl text-lg text-navy/70">בחרו כיתה מהרשימה, אחר כך תאריך ושעות, ושלחו בקשה לאישור ההנהלה.</p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-navy/5" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// "כיתה 12" -> "12"; any other name is shown as is.
const shortName = (name: string) => name.match(/\d+/)?.[0] ?? name;

const DOT = { open: "bg-emerald-500", full: "bg-rose-500", closed: "bg-slate-400" } as const;

async function Content({ searchParams }: { searchParams: PageProps<"/classrooms">["searchParams"] }) {
  await connection();
  const sp = await searchParams;
  const rooms = await listFacilities({ types: ["classroom"] });
  if (rooms.length === 0) return <p className="rounded-2xl bg-white py-10 text-center ring-1 ring-navy/10">אין כרגע כיתות זמינות להזמנה</p>;

  const wanted = Number(Array.isArray(sp.room) ? sp.room[0] : sp.room);
  const room = rooms.find((r) => Number(r.id) === wanted) ?? rooms[0];
  const [status, availability, images] = await Promise.all([availabilityToday(rooms), getAvailability(Number(room.id)), listMedia("facility", Number(room.id))]);

  return (
    <div className="space-y-8">
      <RoomPicker rooms={rooms} selectedId={Number(room.id)} status={status} />
      <RoomDetails key={room.id} room={room} images={images} availability={availability} />
    </div>
  );
}

function RoomPicker({ rooms, selectedId, status }: { rooms: Facility[]; selectedId: number; status: Awaited<ReturnType<typeof availabilityToday>> }) {
  return (
    <section aria-label="בחירת כיתה" className="rounded-2xl bg-white p-4 ring-1 ring-navy/10 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-extrabold">בחרו כיתה ({rooms.length})</h2>
        <ul className="flex flex-wrap gap-3 text-xs text-navy/60">
          <li className="flex items-center gap-1"><span className={`size-2 rounded-full ${DOT.open}`} />פנויה היום</li>
          <li className="flex items-center gap-1"><span className={`size-2 rounded-full ${DOT.full}`} />תפוסה היום</li>
          <li className="flex items-center gap-1"><span className={`size-2 rounded-full ${DOT.closed}`} />סגורה</li>
        </ul>
      </div>
      <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 sm:gap-2 md:grid-cols-12">
        {rooms.map((r) => {
          const on = Number(r.id) === selectedId;
          return (
            <Link
              key={r.id}
              href={`/classrooms?room=${r.id}`}
              scroll={false}
              aria-current={on ? "page" : undefined}
              aria-label={`${r.name}${status.get(Number(r.id)) === "open" ? ", פנויה היום" : ""}`}
              className={`relative grid h-10 place-items-center rounded-xl text-sm font-bold ring-1 transition ${on ? "bg-brand text-white ring-brand shadow-md" : "bg-sand ring-navy/10 hover:ring-brand"}`}
            >
              {shortName(r.name)}
              <span className={`absolute end-1 top-1 size-1.5 rounded-full ${DOT[status.get(Number(r.id)) ?? "open"]}`} />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function RoomDetails({ room: f, images, availability }: { room: Facility; images: { id: number; alt: string }[]; availability: Awaited<ReturnType<typeof getAvailability>> }) {
  const items = splitList(f.equipment);
  const price = f.price_per_hour;
  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
      <div className="space-y-6">
        {images.length > 0 && <Gallery images={images.map((m) => ({ id: m.id, alt: m.alt }))} fallbackAlt={f.name} />}
        <div>
          <h2 className="text-3xl font-extrabold sm:text-4xl">{f.name}</h2>
          {f.description && <p className="mt-3 text-lg leading-relaxed text-navy/70">{f.description}</p>}
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <Stat icon="💰" value={price != null ? formatPrice(price) : "יוגדר"} label="לשעה" />
          <Stat icon="👥" value={f.capacity != null ? String(f.capacity) : "לא הוגדר"} label="קיבולת" />
          <Stat icon="🕒" value={`${formatHour(f.open_hour)}–${formatHour(f.close_hour)}`} label="שעות פעילות" />
        </div>
        {items.length > 0 && (
          <div>
            <h3 className="mb-3 text-lg font-bold">ציוד ומתקנים</h3>
            <div className="flex flex-wrap gap-2">
              {items.map((e) => <span key={e} className="rounded-full bg-white px-3 py-1.5 text-sm ring-1 ring-navy/10">✓ {e}</span>)}
            </div>
          </div>
        )}
        <div className="rounded-2xl bg-indigo-50 p-4 text-sm text-indigo-900 ring-1 ring-indigo-200">💳 <b>השכרה בתשלום</b> לגורמים חיצוניים, באישור ההנהלה.</div>
        {price != null ? (
          <div className="rounded-2xl bg-brand/10 p-5 text-sm">
            <h3 className="mb-2 font-bold text-brand-dark">💡 מחיר דינמי: ככל שמזמינים יותר, משלמים פחות</h3>
            <ul className="space-y-1 text-navy/75">
              <li>1–2 שעות: {formatPrice(priceFor(price, 2).total!)} ל-2 שעות</li>
              <li>3–5 שעות: 10% הנחה (למשל 3 שעות: {formatPrice(priceFor(price, 3).total!)})</li>
              <li>6 שעות ומעלה: 20% הנחה (למשל 6 שעות: {formatPrice(priceFor(price, 6).total!)})</li>
            </ul>
          </div>
        ) : (
          <div className="rounded-2xl bg-navy/5 p-4 text-sm text-navy/70">המחיר לכיתה הזאת טרם הוגדר. אפשר לשלוח בקשה, וההנהלה תחזור עם הצעת מחיר.</div>
        )}
      </div>
      <BookingWidget isCourt={false} facility={f} availability={availability} today={todayIL()} />
    </div>
  );
}
