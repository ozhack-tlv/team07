import Link from "next/link";
import {
  CATEGORIES,
  FACILITY_TYPES,
  LOCATIONS,
  type Facility,
  type FacilityType,
  categoryOf,
  facilityHref,
  formatHour,
  formatPrice,
  splitList,
} from "@/lib/constants";
import type { DayStatus } from "@/lib/data";

// Shows the real photo when one was uploaded, otherwise an attractive placeholder for the facility type.
export function FacilityArt({
  type,
  imageId,
  alt,
  className = "",
  label,
}: {
  type: FacilityType;
  imageId?: number | string | null;
  alt?: string | null;
  className?: string;
  label?: string;
}) {
  const t = FACILITY_TYPES[type];
  if (imageId) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/media/${imageId}`} alt={alt || label || t.label} loading="lazy" className={`object-cover ${className}`} />;
  }
  return (
    <div
      className={`relative grid place-items-center overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}
      role="img"
      aria-label={`${label ?? t.label}: תמונה תתווסף בקרוב`}
    >
      <div className="absolute -start-10 -top-10 size-40 rounded-full bg-white/15" />
      <div className="absolute -bottom-12 end-0 size-52 rounded-full bg-white/10" />
      <span className="relative text-6xl drop-shadow-lg transition duration-500 group-hover:scale-110">{t.emoji}</span>
      <span className="absolute bottom-2 start-3 rounded-full bg-black/25 px-2 py-0.5 text-[11px] text-white/90">תמונה בקרוב</span>
    </div>
  );
}

const STATUS_BADGE: Record<DayStatus, { text: string; cls: string }> = {
  open: { text: "● זמין להזמנה", cls: "bg-emerald-100 text-emerald-800" },
  full: { text: "● תפוס להיום", cls: "bg-rose-100 text-rose-700" },
  closed: { text: "● סגור היום", cls: "bg-slate-200 text-slate-600" },
};

export function Stat({ icon, value, label }: { icon: string; value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-navy/10">
      <div className="text-xl">{icon}</div>
      <div className="mt-1 text-lg font-extrabold">{value}</div>
      <div className="text-xs text-navy/60">{label}</div>
    </div>
  );
}

// One catalog card standing for all classrooms (they share the /classrooms page).
export function ClassroomsCard({ rooms, index = 0, openCount }: { rooms: Facility[]; index?: number; openCount: number }) {
  const first = rooms[0];
  const cat = CATEGORIES[categoryOf(first.type)];
  const prices = rooms.map((r) => r.price_per_hour).filter((p): p is number => p != null);
  const caps = rooms.map((r) => r.capacity).filter((c): c is number => c != null);
  return (
    <Link
      href="/classrooms"
      style={{ animationDelay: `${Math.min(index, 12) * 50}ms` }}
      className="rise group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-navy/10 transition hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="relative">
        <FacilityArt type={first.type} imageId={first.image_id} alt={first.image_alt} label="כיתות לימוד" className="h-40 w-full" />
        <span className={`absolute end-3 top-3 rounded-full px-2.5 py-1 text-xs font-bold shadow ${openCount > 0 ? STATUS_BADGE.open.cls : STATUS_BADGE.full.cls}`}>
          {openCount > 0 ? `● ${openCount} כיתות פנויות היום` : STATUS_BADGE.full.text}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full bg-navy/5 px-2.5 py-0.5 text-xs font-semibold">{cat.emoji} {cat.label}</span>
        </div>
        <h3 className="text-lg font-bold leading-snug">כיתות לימוד ({rooms.length})</h3>
        <p className="line-clamp-2 text-sm text-navy/65">בוחרים כיתה אחת מתוך {rooms.length} בעמוד אחד, ומזמינים תאריך ושעות.</p>
        <div className="mt-auto flex items-end justify-between pt-3 text-sm">
          <div className="text-navy/60">
            {caps.length > 0 && <div>👥 עד {Math.max(...caps)}</div>}
            <div>🕒 {formatHour(Math.min(...rooms.map((r) => r.open_hour)))}–{formatHour(Math.max(...rooms.map((r) => r.close_hour)))}</div>
          </div>
          <div className="text-end">
            {prices.length > 0 ? (
              <><span className="text-navy/60">החל מ-</span><span className="text-xl font-extrabold text-brand">{formatPrice(Math.min(...prices))}</span><span className="text-navy/60"> / שעה</span></>
            ) : (
              <span className="text-xs font-semibold text-navy/55">מחיר יקבע ע״י ההנהלה</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

export function FacilityCard({ f, index = 0, status }: { f: Facility; index?: number; status?: DayStatus }) {
  const cat = CATEGORIES[categoryOf(f.type)];
  const activities = splitList(f.activities);
  const amenities = splitList(f.equipment);
  return (
    <Link
      href={facilityHref(f.id, f.type)}
      style={{ animationDelay: `${Math.min(index, 12) * 50}ms` }}
      className="rise group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-navy/10 transition hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="relative">
        <FacilityArt type={f.type} imageId={f.image_id} alt={f.image_alt} label={f.name} className="h-40 w-full" />
        {status && <span className={`absolute end-3 top-3 rounded-full px-2.5 py-1 text-xs font-bold shadow ${STATUS_BADGE[status].cls}`}>{STATUS_BADGE[status].text}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full bg-navy/5 px-2.5 py-0.5 text-xs font-semibold">{cat.emoji} {cat.label}</span>
          {f.location && <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800">{LOCATIONS[f.location]}</span>}
        </div>
        <h3 className="text-lg font-bold leading-snug">{f.name}</h3>
        {activities.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {activities.map((a) => <span key={a} className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand-dark">{a}</span>)}
          </div>
        )}
        <p className="line-clamp-2 text-sm text-navy/65">{f.description}</p>
        {amenities.length > 0 && <p className="line-clamp-1 text-xs text-navy/55">✓ {amenities.join(" · ")}</p>}
        <div className="mt-auto flex items-end justify-between pt-3 text-sm">
          <div className="text-navy/60">
            {f.capacity != null && <div>👥 עד {f.capacity}</div>}
            <div>🕒 {formatHour(f.open_hour)}–{formatHour(f.close_hour)}</div>
          </div>
          <div className="text-end">
            {f.price_per_hour != null ? (
              <><span className="text-xl font-extrabold text-brand">{formatPrice(f.price_per_hour)}</span><span className="text-navy/60"> / שעה</span></>
            ) : (
              <span className="text-xs font-semibold text-navy/55">מחיר יקבע ע״י ההנהלה</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
