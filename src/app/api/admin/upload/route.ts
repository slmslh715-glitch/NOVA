import { requireApiAdmin } from "@/lib/auth";
import { MAX_FILES, MAX_FILE_BYTES, detectImage, notSupportedImage } from "@/lib/image";
import { BLOB_NOT_CONFIGURED_ERROR, saveImage, uploadMode } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;

  const mode = uploadMode();
  return Response.json({
    mode,
    ...(mode === "unavailable" ? { error: BLOB_NOT_CONFIGURED_ERROR } : {}),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;

  if (uploadMode() === "unavailable") {
    return Response.json({ error: BLOB_NOT_CONFIGURED_ERROR }, { status: 503 });
  }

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
      return Response.json({ error: notSupportedImage(file.name) }, { status: 400 });
    }
    urls.push(await saveImage(buf, kind.ext));
  }

  if (!urls.length) {
    return Response.json({ error: "No valid images received." }, { status: 400 });
  }
  return Response.json({ urls });
}
