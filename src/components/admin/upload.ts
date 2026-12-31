import { upload } from "@vercel/blob/client";

export const ACCEPTED_TYPES = "image/jpeg,image/png,image/webp,image/gif,image/avif";
export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const MAX_PER_REQUEST = 12;

type UploadMode = "blob" | "local" | "unavailable";

const EXT_BY_CONTENT_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

const EXT_BY_EXTENSION: Record<string, string> = {
  jpg: "jpg",
  jpeg: "jpg",
  png: "png",
  webp: "webp",
  gif: "gif",
  avif: "avif",
};

function notSupportedImage(name: string): string {
  return `"${name}" is not a supported image. Use JPG, PNG, WebP, GIF or AVIF.`;
}

export function validateImageFiles(files: File[]): string | null {
  for (const file of files) {
    if (file.size === 0) return `"${file.name}" is empty.`;
    if (file.size > MAX_UPLOAD_BYTES) return `"${file.name}" is larger than 12 MB.`;
    if (file.type && !ACCEPTED_TYPES.split(",").includes(file.type)) {
      return notSupportedImage(file.name);
    }
  }
  return null;
}

function extensionFor(file: File): string {
  const byType = EXT_BY_CONTENT_TYPE[file.type];
  if (byType) return byType;
  const match = /\.([a-z0-9]+)$/i.exec(file.name);
  const byName = match ? EXT_BY_EXTENSION[match[1].toLowerCase()] : undefined;
  if (byName) return byName;
  throw new Error(notSupportedImage(file.name));
}

async function readUploadMode(): Promise<UploadMode> {
  const res = await fetch("/api/admin/upload", { cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as { mode?: UploadMode; error?: string };
  if (!res.ok || !data.mode) throw new Error(data.error ?? "Upload failed. Try again.");
  if (data.mode === "unavailable") throw new Error(data.error ?? "Image storage is not configured.");
  return data.mode;
}

async function uploadImagesToServer(files: File[]): Promise<string[]> {
  const urls: string[] = [];
  for (let i = 0; i < files.length; i += MAX_PER_REQUEST) {
    const chunk = files.slice(i, i + MAX_PER_REQUEST);
    const form = new FormData();
    for (const file of chunk) form.append("files", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: form });
    const data = (await res.json().catch(() => ({}))) as { urls?: string[]; error?: string };
    if (!res.ok || !data.urls) throw new Error(data.error ?? "Upload failed. Try again.");
    urls.push(...data.urls);
  }
  return urls;
}

async function discardBlobs(urls: string[]): Promise<void> {
  if (!urls.length) return;
  try {
    await fetch("/api/admin/upload/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ discard: urls }),
    });
  } catch {
    // Best-effort cleanup: the batch was already rejected.
  }
}

async function uploadImagesToBlob(files: File[]): Promise<string[]> {
  const planned = files.map((file) => ({ file, pathname: `${crypto.randomUUID()}.${extensionFor(file)}` }));

  const uploaded: { url: string; name: string }[] = [];
  try {
    for (const { file, pathname } of planned) {
      const blob = await upload(pathname, file, {
        access: "public",
        handleUploadUrl: "/api/admin/upload/blob",
        contentType: file.type || undefined,
      });
      uploaded.push({ url: blob.url, name: file.name });
    }
  } catch {
    await discardBlobs(uploaded.map((item) => item.url));
    throw new Error("Upload failed. Make sure you are still signed in and try again.");
  }

  const res = await fetch("/api/admin/upload/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ files: uploaded }),
  });
  const data = (await res.json().catch(() => ({}))) as { urls?: string[]; error?: string };
  if (!res.ok || !data.urls) throw new Error(data.error ?? "Upload failed. Try again.");
  return data.urls;
}

export async function uploadImages(files: File[]): Promise<string[]> {
  const mode = await readUploadMode();
  if (mode === "blob") return uploadImagesToBlob(files);
  return uploadImagesToServer(files);
}
