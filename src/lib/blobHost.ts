import { parseStoreId } from "./blobUpload";

/**
 * Hostname of this project's own public Vercel Blob store, or null when no valid
 * store is configured. Accepts the raw BLOB_STORE_ID (with or without the `store_`
 * prefix) and falls back to the store id embedded in BLOB_READ_WRITE_TOKEN.
 */
export function ownBlobHost(env: Record<string, string | undefined> = process.env): string | null {
  const fromStoreId = (env.BLOB_STORE_ID ?? "").trim().replace(/^store_/, "");
  const storeId = /^[A-Za-z0-9-]+$/.test(fromStoreId) ? fromStoreId : parseStoreId(env.BLOB_READ_WRITE_TOKEN);
  return storeId ? `${storeId.toLowerCase()}.public.blob.vercel-storage.com` : null;
}
