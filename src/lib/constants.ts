// Shared (server + client) constants and pure helpers for OzSpace.

// Every physical facility is one row in `facilities`. The type decides the look and the catalog category.
export const FACILITY_TYPES = {
  court: { label: "מגרש ספורט", emoji: "🏟️", from: "#15803d", to: "#4ade80" },
  classroom: { label: "כיתת לימוד", emoji: "🎓", from: "#4f46e5", to: "#818cf8" },
  auditorium: { label: "אודיטוריום", emoji: "🎭", from: "#9333ea", to: "#c084fc" },
  meeting: { label: "חדר ישיבות", emoji: "💼", from: "#0369a1", to: "#38bdf8" },
  studio: { label: "אולפן ריקוד", emoji: "💃", from: "#be185d", to: "#f472b6" },
  art: { label: "כיתת אמנות", emoji: "🎨", from: "#c2410c", to: "#fb923c" },
  lab: { label: "מעבדת מחשבים", emoji: "💻", from: "#0f766e", to: "#2dd4bf" },
} as const;

export type FacilityType = keyof typeof FACILITY_TYPES;
export const TYPE_KEYS = Object.keys(FACILITY_TYPES) as FacilityType[];
export const isFacilityType = (v: string): v is FacilityType => v in FACILITY_TYPES;

// Catalog categories. "equipment" is lending (not rental) and is shown separately.
export const CATEGORIES = {
  courts: { label: "מגרשי ספורט", emoji: "🏟️", types: ["court"] },
  classrooms: { label: "כיתות לימוד", emoji: "🎓", types: ["classroom"] },
  events: { label: "ישיבות ואירועים", emoji: "🎭", types: ["auditorium", "meeting"] },
  creative: { label: "חללים יצירתיים", emoji: "🎨", types: ["studio", "art"] },
  labs: { label: "מעבדות מחשבים", emoji: "💻", types: ["lab"] },
  equipment: { label: "ציוד ספורט (השאלה)", emoji: "🎒", types: [] },
} as const;
export type CategoryKey = keyof typeof CATEGORIES;
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as CategoryKey[];
export const isCategory = (v: string): v is CategoryKey => v in CATEGORIES;
export const categoryOf = (type: FacilityType): CategoryKey =>
  (CATEGORY_KEYS.find((k) => (CATEGORIES[k].types as readonly string[]).includes(type)) ?? "events");

// Classrooms share one page (a room picker); every other facility has its own page.
export const facilityHref = (id: number | string, type: FacilityType) => (type === "classroom" ? `/classrooms?room=${id}` : `/facilities/${id}`);

export const LOCATIONS ={ indoor: "מקורה", outdoor: "חיצוני" } as const;
export type Location = keyof typeof LOCATIONS;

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
  capacity: number | null; // null = not configured yet
  price_per_hour: number | null; // null = not configured yet
  open_hour: number;
  close_hour: number;
  equipment: string; // amenities, comma separated
  active: boolean;
  break_free: boolean;
  location: Location | null;
  activities: string; // supported activities, comma separated (empty = no activity choice)
  image_id: number | string | null; // main image (media.id), null = placeholder
  image_alt: string | null;
};

export const splitList = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export type Booking = {
  id: number;
  facility_id: number;
  facility_name: string;
  facility_type: FacilityType;
  customer_name: string;
  email: string;
  phone: string;
  purpose: string;
  activity: string;
  booking_date: string; // YYYY-MM-DD
  start_hour: number;
  end_hour: number;
  total_price: number | null;
  status: BookingStatus;
  admin_note: string;
  created_at: string;
};

// Dynamic pricing: longer rentals get a discount. A missing price stays missing (never invented).
export function priceFor(pricePerHour: number | null, hours: number) {
  if (pricePerHour == null) return { base: null, discount: 0, total: null, saved: 0 };
  const discount = hours >= 6 ? 0.2 : hours >= 3 ? 0.1 : 0;
  const base = pricePerHour * hours;
  const total = Math.round(base * (1 - discount));
  return { base, discount, total, saved: base - total };
}

export const formatPrice = (n: number) => `₪${n.toLocaleString("he-IL")}`;
export const priceOrTbd = (n: number | null) => (n == null ? "מחיר יקבע" : formatPrice(n));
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
