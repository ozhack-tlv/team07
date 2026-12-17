"use client";

import { useState } from "react";

export type GalleryImage = { id: number | string; alt: string };

// Main photo + clickable thumbnails (only rendered when the facility has more than one photo).
export function Gallery({ images, fallbackAlt }: { images: GalleryImage[]; fallbackAlt: string }) {
  const [i, setI] = useState(0);
  const cur = images[i];
  return (
    <div className="space-y-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/media/${cur.id}`} alt={cur.alt || fallbackAlt} className="h-64 w-full rounded-3xl object-cover sm:h-80" />
      {cur.alt && <p className="text-xs text-navy/55">{cur.alt}</p>}
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((im, n) => (
            <button key={im.id} type="button" onClick={() => setI(n)} className={`shrink-0 overflow-hidden rounded-xl ring-2 ${n === i ? "ring-brand" : "ring-transparent"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/media/${im.id}`} alt={im.alt || fallbackAlt} className="size-16 object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
