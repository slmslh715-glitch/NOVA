export const ACCEPTED_TYPES = "image/jpeg,image/png,image/webp,image/gif,image/avif";
export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const MAX_PER_REQUEST = 12;

export function validateImageFiles(files: File[]): string | null {
  for (const file of files) {
    if (file.size === 0) return `"${file.name}" is empty.`;
    if (file.size > MAX_UPLOAD_BYTES) return `"${file.name}" is larger than 12 MB.`;
    if (file.type && !ACCEPTED_TYPES.split(",").includes(file.type)) {
      return `"${file.name}" is not a supported image. Use JPG, PNG, WebP, GIF or AVIF.`;
    }
  }
  return null;
}

export async function uploadImages(files: File[]): Promise<string[]> {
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
