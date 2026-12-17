import "server-only";
import { sql } from "@/lib/db";

// ---------------------------------------------------------------------------
// Image storage layer. Everything that touches image bytes goes through `ImageStore`.
// Today the bytes live in Postgres (table `media`), because the hosting (Vercel) has no
// persistent disk. For production at scale, implement ImageStore with S3 / Vercel Blob /
// Cloudflare R2 (keep the `media` rows for alt text, order and "main" flag) and swap `store` below.
// ---------------------------------------------------------------------------

export type OwnerKind = "facility" | "equipment";
export type MediaInfo = { id: number; alt: string; is_main: boolean; sort_order: number; content_type: string; size_bytes: number };

export interface ImageStore {
  put(kind: OwnerKind, ownerId: number, file: { bytes: Buffer; contentType: string; alt: string }): Promise<number>;
  get(id: number): Promise<{ bytes: Buffer; contentType: string } | null>;
  remove(id: number): Promise<void>;
}

const dbStore: ImageStore = {
  async put(kind, ownerId, f) {
    const hex = "\\x" + f.bytes.toString("hex");
    const rows = await sql`
      insert into media (owner_kind, owner_id, alt, content_type, size_bytes, data, is_main, sort_order)
      values (${kind}, ${ownerId}, ${f.alt}, ${f.contentType}, ${f.bytes.length}, ${hex}::bytea,
        not exists (select 1 from media where owner_kind = ${kind} and owner_id = ${ownerId}),
        (select coalesce(max(sort_order), 0) + 1 from media where owner_kind = ${kind} and owner_id = ${ownerId}))
      returning id`;
    return Number(rows[0].id);
  },
  async get(id) {
    const rows = await sql`select data, content_type from media where id = ${id}`;
    if (!rows.length) return null;
    const raw = rows[0].data as unknown;
    const bytes =
      typeof raw === "string" ? Buffer.from(raw.replace(/^\\x/, ""), "hex") : Buffer.from(raw as Uint8Array);
    return { bytes, contentType: String(rows[0].content_type) };
  },
  async remove(id) {
    await sql`delete from media where id = ${id}`;
  },
};

const store: ImageStore = dbStore;

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

// Detect the real image type from the file's first bytes (never trust the browser's label). No SVG on purpose.
export function sniffImageType(b: Buffer): string | null {
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b.subarray(0, 4).toString("hex") === "89504e47") return "image/png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (b.subarray(0, 3).toString() === "GIF") return "image/gif";
  return null;
}

export async function saveImage(kind: OwnerKind, ownerId: number, bytes: Buffer, alt: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (bytes.length === 0) return { ok: false, error: "הקובץ ריק" };
  if (bytes.length > MAX_IMAGE_BYTES) return { ok: false, error: "התמונה גדולה מדי (עד 3MB)" };
  const contentType = sniffImageType(bytes);
  if (!contentType) return { ok: false, error: "סוג קובץ לא נתמך. אפשר JPG, PNG, WebP או GIF" };
  await store.put(kind, ownerId, { bytes, contentType, alt });
  return { ok: true };
}

export const readImage = (id: number) => store.get(id);

export async function listMedia(kind: OwnerKind, ownerId: number): Promise<MediaInfo[]> {
  const rows = await sql`select id, alt, is_main, sort_order, content_type, size_bytes from media
    where owner_kind = ${kind} and owner_id = ${ownerId} order by is_main desc, sort_order, id`;
  return rows as MediaInfo[];
}

export async function deleteImage(id: number) {
  const rows = await sql`select owner_kind, owner_id, is_main from media where id = ${id}`;
  if (!rows.length) return;
  await store.remove(id);
  if (rows[0].is_main) {
    // promote the next image to main
    await sql`update media set is_main = true where id = (
      select id from media where owner_kind = ${rows[0].owner_kind} and owner_id = ${rows[0].owner_id} order by sort_order, id limit 1)`;
  }
}

export async function setMainImage(id: number) {
  const rows = await sql`select owner_kind, owner_id from media where id = ${id}`;
  if (!rows.length) return;
  await sql`update media set is_main = (id = ${id}) where owner_kind = ${rows[0].owner_kind} and owner_id = ${rows[0].owner_id}`;
}

export async function setImageAlt(id: number, alt: string) {
  await sql`update media set alt = ${alt} where id = ${id}`;
}

export async function deleteOwnerMedia(kind: OwnerKind, ownerId: number) {
  await sql`delete from media where owner_kind = ${kind} and owner_id = ${ownerId}`;
}

export async function listAllMedia(kind: OwnerKind): Promise<Map<number, MediaInfo[]>> {
  const rows = await sql`select id, owner_id, alt, is_main, sort_order, content_type, size_bytes from media
    where owner_kind = ${kind} order by is_main desc, sort_order, id`;
  const m = new Map<number, MediaInfo[]>();
  for (const r of rows) m.set(Number(r.owner_id), [...(m.get(Number(r.owner_id)) ?? []), r as MediaInfo]);
  return m;
}
