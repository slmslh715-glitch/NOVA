import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { apiRoute } from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { ALLOWED_IMAGE_TYPES, MAX_FILE_BYTES, isUploadPathname } from "@/lib/image";
import { BLOB_NOT_CONFIGURED_ERROR, uploadMode } from "@/lib/storage";

export const runtime = "nodejs";

export const POST = apiRoute(async (request: Request) => {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (uploadMode() !== "blob" || !token) {
    return Response.json({ error: BLOB_NOT_CONFIGURED_ERROR }, { status: 503 });
  }

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || body.type !== "blob.generate-client-token") {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const result = await handleUpload({
      token,
      request,
      body,
      onBeforeGenerateToken: async (pathname) => {
        if (!isUploadPathname(pathname)) {
          throw new Error("Invalid upload path.");
        }
        return {
          allowedContentTypes: [...ALLOWED_IMAGE_TYPES],
          maximumSizeInBytes: MAX_FILE_BYTES,
          addRandomSuffix: false,
          allowOverwrite: false,
          tokenPayload: JSON.stringify({ userId: auth.user.id }),
        };
      },
    });
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid request.";
    return Response.json({ error: message }, { status: 400 });
  }
});
