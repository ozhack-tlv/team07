import { STATUS, type BookingStatus } from "@/lib/constants";

export function StatusBadge({ status }: { status: BookingStatus }) {
  const s = STATUS[status];
  return <span className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${s.cls}`}>{s.label}</span>;
}
