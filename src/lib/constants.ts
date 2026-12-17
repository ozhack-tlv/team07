// Shared (server + client) constants and pure helpers for OzSpace.

export const FACILITY_TYPES = {
  classroom: { label: "כיתות", emoji: "🎓", from: "#4f46e5", to: "#818cf8" },
  basketball: { label: "מגרשי כדורסל", emoji: "🏀", from: "#ea580c", to: "#fb923c" },
  football: { label: "מגרשי כדורגל", emoji: "⚽", from: "#15803d", to: "#4ade80" },
  auditorium: { label: "אולמות", emoji: "🎭", from: "#9333ea", to: "#c084fc" },
  meeting: { label: "חדרי ישיבות", emoji: "💼", from: "#0369a1", to: "#38bdf8" },
  other: { label: "חללים נוספים", emoji: "🎵", from: "#be185d", to: "#f472b6" },
  equipment: { label: "ציוד ספורט", emoji: "🎽", from: "#b45309", to: "#fbbf24" },
} as const;

export type FacilityType = keyof typeof FACILITY_TYPES;
export const TYPE_KEYS = Object.keys(FACILITY_TYPES) as FacilityType[];
export const isFacilityType = (v: string): v is FacilityType => v in FACILITY_TYPES;

export const STATUS = {
  pending: { label: "ממתין לאישור", cls: "bg-amber-100 text-amber-800 ring-amber-200" },
  approved: { label: "מאושר", cls: "bg-emerald-100 text-emerald-800 ring-emerald-200" },
  rejected: { label: "נדחה", cls: "bg-rose-100 text-rose-800 ring-rose-200" },
  cancelled: { label: "בוטל", cls: "bg-slate-100 text-slate-600 ring-slate-200" },
} as const;
export type BookingStatus = keyof typeof STATUS;

export type Facility = {
  id: number;
  name: string;
  type: FacilityType;
  description: string;
  capacity: number;
  price_per_hour: number;
  open_hour: number;
  close_hour: number;
  equipment: string;
  active: boolean;
};

export type Booking = {
  id: number;
  facility_id: number;
  facility_name: string;
  facility_type: FacilityType;
  customer_name: string;
  email: string;
  phone: string;
  purpose: string;
  booking_date: string; // YYYY-MM-DD
  start_hour: number;
  end_hour: number;
  total_price: number;
  status: BookingStatus;
  admin_note: string;
  created_at: string;
};

// Dynamic pricing: longer rentals get a discount.
export function priceFor(pricePerHour: number, hours: number) {
  const discount = hours >= 6 ? 0.2 : hours >= 3 ? 0.1 : 0;
  const base = pricePerHour * hours;
  const total = Math.round(base * (1 - discount));
  return { base, discount, total, saved: base - total };
}

export const formatPrice = (n: number) => `₪${n.toLocaleString("he-IL")}`;
export const formatHour = (h: number) => `${String(h).padStart(2, "0")}:00`;
export const formatRange = (s: number, e: number) => `${formatHour(s)}–${formatHour(e)}`;

export function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("he-IL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

// Today's date in Israel as YYYY-MM-DD.
export function todayIL() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
}

export function addDays(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function hourNowIL() {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", hour12: false }).format(new Date())) % 24;
}
