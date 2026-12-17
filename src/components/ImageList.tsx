import { deleteImageAction, setMainImageAction, updateAltAction } from "@/app/admin/media-actions";
import type { MediaInfo } from "@/lib/media";
import { ImageUploader } from "./ImageUploader";

// Admin image manager: current photos (main / delete / alt text) + uploader.
export function ImageManager({ kind, ownerId, images }: { kind: "facility" | "equipment"; ownerId: number | string; images: MediaInfo[] }) {
  return (
    <div className="space-y-3">
      <h3 className="font-bold">תמונות</h3>
      {images.length === 0 ? (
        <p className="text-sm text-navy/55">אין תמונות. מוצג תחליף ברירת מחדל.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((m) => (
            <li key={m.id} className="space-y-2 rounded-xl bg-white p-2 ring-1 ring-navy/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/media/${m.id}`} alt={m.alt} className="h-28 w-full rounded-lg object-cover" />
              <form action={updateAltAction} className="flex gap-1">
                <input type="hidden" name="id" value={m.id} />
                <input name="alt" defaultValue={m.alt} placeholder="תיאור (alt)" className="min-w-0 flex-1 rounded bg-sand px-2 py-1 text-xs ring-1 ring-navy/10" />
                <button className="rounded bg-navy/10 px-2 text-xs font-semibold">שמירה</button>
              </form>
              <div className="flex items-center justify-between text-xs">
                {m.is_main ? (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">תמונה ראשית</span>
                ) : (
                  <form action={setMainImageAction}><input type="hidden" name="id" value={m.id} /><button className="font-semibold text-brand underline">הגדרה כראשית</button></form>
                )}
                <form action={deleteImageAction}><input type="hidden" name="id" value={m.id} /><button className="font-semibold text-rose-600 underline">מחיקה</button></form>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ImageUploader kind={kind} ownerId={ownerId} />
    </div>
  );
}
