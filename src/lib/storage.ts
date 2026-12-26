import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { UPLOADS_DIR } from "./db";

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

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
  await mkdir(UPLOADS_DIR, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ UPLOADS_DIR, name), buf);
  return `/media/${name}`;
}
