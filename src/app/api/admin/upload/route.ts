import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { requireApiAdmin } from "@/lib/auth";
import { UPLOADS_DIR } from "@/lib/db";

export const runtime = "nodejs";

const MAX_FILE_BYTES = 12 * 1024 * 1024;
const MAX_FILES = 12;

function detectImage(buf: Buffer): { ext: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg" };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: "png" };
  }
  const head6 = buf.subarray(0, 6).toString("ascii");
  if (head6 === "GIF87a" || head6 === "GIF89a") return { ext: "gif" };
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return { ext: "webp" };
  }
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis") return { ext: "avif" };
  }
  return null;
}

export async function POST(request: Request) {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Upload must be sent as form data." }, { status: 400 });
  }

  const entries = form.getAll("files").filter((v): v is File => v instanceof File);
  if (!entries.length) {
    return Response.json({ error: "No files received." }, { status: 400 });
  }
  if (entries.length > MAX_FILES) {
    return Response.json({ error: `Upload up to ${MAX_FILES} images at a time.` }, { status: 400 });
  }

  const urls: string[] = [];
  for (const file of entries) {
    if (file.size === 0) continue;
    if (file.size > MAX_FILE_BYTES) {
      return Response.json({ error: `"${file.name}" is larger than 12 MB.` }, { status: 400 });
    }
    const buf = Buffer.from(await file.arrayBuffer());
    const kind = detectImage(buf);
    if (!kind) {
      return Response.json(
        { error: `"${file.name}" is not a supported image. Use JPG, PNG, WebP, GIF or AVIF.` },
        { status: 400 },
      );
    }
    const name = `${randomUUID()}.${kind.ext}`;
    await writeFile(path.join(/*turbopackIgnore: true*/ UPLOADS_DIR, name), buf);
    urls.push(`/media/${name}`);
  }

  if (!urls.length) {
    return Response.json({ error: "No valid images received." }, { status: 400 });
  }
  return Response.json({ urls });
}
