import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";
import { UPLOADS_DIR } from "./db";
import { isUploadPathname } from "./image";

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

export const BLOB_NOT_CONFIGURED_ERROR =
  "Image storage is not configured: BLOB_READ_WRITE_TOKEN is missing. Connect a Vercel Blob store to this project and redeploy.";

export type UploadMode = "blob" | "local" | "unavailable";

export function uploadMode(): UploadMode {
  if (process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  if (process.env.VERCEL) return "unavailable";
  return "local";
}

export class StorageUnavailableError extends Error {
  constructor() {
    super(BLOB_NOT_CONFIGURED_ERROR);
    this.name = "StorageUnavailableError";
  }
}

export function usesBlobStorage(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export async function saveImage(buf: Buffer, ext: string): Promise<string> {
  const name = `${randomUUID()}.${ext}`;
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (token) {
    const blob = await put(name, buf, {
      access: "public",
      contentType: CONTENT_TYPES[ext] ?? "application/octet-stream",
      addRandomSuffix: false,
      token,
    });
    return blob.url;
  }
  if (process.env.VERCEL) {
    throw new StorageUnavailableError();
  }
  await mkdir(UPLOADS_DIR, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ UPLOADS_DIR, name), buf);
  return `/media/${name}`;
}

/** Best-effort removal of files written by saveImage; ignores anything it does not recognise. */
export async function deleteStoredFiles(urls: string[]): Promise<void> {
  const localNames: string[] = [];
  const blobUrls: string[] = [];
  for (const url of urls) {
    const name = url.startsWith("/media/") ? url.slice("/media/".length) : "";
    if (name && isUploadPathname(name)) localNames.push(name);
    else if (url.startsWith("https://")) blobUrls.push(url);
  }
  await Promise.all(
    localNames.map((name) =>
      unlink(path.join(/*turbopackIgnore: true*/ UPLOADS_DIR, name)).catch(() => undefined),
    ),
  );
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (blobUrls.length && token) {
    await del(blobUrls, { token }).catch(() => undefined);
  }
}
