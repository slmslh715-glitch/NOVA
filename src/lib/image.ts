export const MAX_FILE_BYTES = 12 * 1024 * 1024;
export const MAX_FILES = 12;

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export const EXT_BY_CONTENT_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export const EXT_BY_EXTENSION: Record<string, string> = {
  jpg: "jpg",
  jpeg: "jpg",
  png: "png",
  webp: "webp",
  gif: "gif",
  avif: "avif",
};

export function notSupportedImage(name: string): string {
  return `"${name}" is not a supported image. Use JPG, PNG, WebP, GIF or AVIF.`;
}

/** 64 bytes are enough to tell every supported format apart. */
export const MAGIC_HEAD_BYTES = 64;

export function detectImage(buf: Buffer | Uint8Array): { ext: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg" };
  if (Buffer.from(buf.subarray(0, 8)).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: "png" };
  }
  const head6 = Buffer.from(buf.subarray(0, 6)).toString("ascii");
  if (head6 === "GIF87a" || head6 === "GIF89a") return { ext: "gif" };
  if (
    Buffer.from(buf.subarray(0, 4)).toString("ascii") === "RIFF" &&
    Buffer.from(buf.subarray(8, 12)).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp" };
  }
  if (Buffer.from(buf.subarray(4, 8)).toString("ascii") === "ftyp") {
    const brand = Buffer.from(buf.subarray(8, 12)).toString("ascii");
    if (brand === "avif" || brand === "avis") return { ext: "avif" };
  }
  return null;
}

/** Uploads always use a lowercase UUID plus a supported extension and never contain folders. */
export const UPLOAD_PATHNAME_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|gif|avif)$/;

export function isUploadPathname(pathname: string): boolean {
  return UPLOAD_PATHNAME_PATTERN.test(pathname);
}
