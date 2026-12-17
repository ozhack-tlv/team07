"use client";

import { startTransition, useActionState, useState } from "react";
import { type UploadState, uploadImagesAction } from "@/app/admin/media-actions";

// Shrinks a photo in the browser (max 1600px, JPEG) so uploads stay small and fast.
async function shrink(file: File): Promise<File> {
  if (file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // the server validates type and size anyway
  }
}

export function ImageUploader({ kind, ownerId }: { kind: "facility" | "equipment"; ownerId: number | string }) {
  const [state, action, busy] = useActionState<UploadState, FormData>(uploadImagesAction, null);
  const [working, setWorking] = useState(false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const fd = new FormData(formEl);
    setWorking(true);
    startTransition(async () => {
      const out = new FormData();
      for (const k of ["kind", "ownerId", "alt"]) out.set(k, String(fd.get(k) ?? ""));
      for (const f of fd.getAll("files")) if (f instanceof File && f.size > 0) out.append("files", await shrink(f));
      action(out);
      setWorking(false);
      formEl.reset();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-xl bg-sand p-3">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="ownerId" value={String(ownerId)} />
      <div className="text-sm font-bold">📷 העלאת תמונות (לא חובה)</div>
      <input name="files" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple required className="block w-full text-sm" />
      <input name="alt" placeholder="תיאור התמונה (alt) לנגישות" maxLength={200} className="w-full rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-navy/10" />
      {state?.error && <p role="alert" className="text-sm font-medium text-rose-600">{state.error}</p>}
      {state?.ok && <p className="text-sm font-medium text-emerald-700">✅ {state.ok}</p>}
      <button disabled={busy || working} className="rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
        {busy || working ? "מעלה..." : "העלאה"}
      </button>
      <p className="text-xs text-navy/50">התמונה הראשונה הופכת לתמונה הראשית. אפשר לשנות אחר כך.</p>
    </form>
  );
}
