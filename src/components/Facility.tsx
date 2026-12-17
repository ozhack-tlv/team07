import Link from "next/link";
import { FACILITY_TYPES, type Facility, formatHour, formatPrice } from "@/lib/constants";

export function FacilityArt({ type, className = "" }: { type: Facility["type"]; className?: string }) {
  const t = FACILITY_TYPES[type];
  return (
    <div
      className={`relative grid place-items-center overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}
      aria-hidden
    >
      <div className="absolute -start-10 -top-10 size-40 rounded-full bg-white/15" />
      <div className="absolute -bottom-12 end-0 size-52 rounded-full bg-white/10" />
      <span className="relative text-6xl drop-shadow-lg transition duration-500 group-hover:scale-110">{t.emoji}</span>
    </div>
  );
}

export function FacilityCard({ f, index = 0 }: { f: Facility; index?: number }) {
  return (
    <Link
      href={`/facilities/${f.id}`}
      style={{ animationDelay: `${index * 60}ms` }}
      className="rise group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-navy/10 transition hover:-translate-y-1 hover:shadow-xl"
    >
      <FacilityArt type={f.type} className="h-40" />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <span className="w-fit rounded-full bg-navy/5 px-2.5 py-0.5 text-xs font-semibold">{FACILITY_TYPES[f.type].label}</span>
        <h3 className="text-lg font-bold leading-snug">{f.name}</h3>
        <p className="line-clamp-2 text-sm text-navy/65">{f.description}</p>
        <div className="mt-auto flex items-end justify-between pt-3 text-sm">
          <div className="text-navy/60">
            {f.capacity > 0 && <div>👥 עד {f.capacity}</div>}
            <div>🕒 {formatHour(f.open_hour)}–{formatHour(f.close_hour)}</div>
          </div>
          <div className="text-end">
            <span className="text-xl font-extrabold text-brand">{formatPrice(f.price_per_hour)}</span>
            <span className="text-navy/60"> / שעה</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
