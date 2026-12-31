import { del } from "@vercel/blob";
import { z } from "zod";
import { apiRoute } from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { blobHostForStore, discardBlobs, parseStoreId, verifyBlobBatch, type BlobBatchOps } from "@/lib/blobUpload";
import { MAGIC_HEAD_BYTES, MAX_FILES } from "@/lib/image";
import { BLOB_NOT_CONFIGURED_ERROR, uploadMode } from "@/lib/storage";

export const runtime = "nodejs";

const verifySchema = z.object({
  files: z
    .array(z.object({ url: z.string().min(1).max(2048), name: z.string().min(1).max(255) }))
    .min(1)
    .max(MAX_FILES),
});

const discardSchema = z.object({
  discard: z.array(z.string().min(1).max(2048)).min(1).max(MAX_FILES),
});

async function readBlobHead(url: string): Promise<Buffer | null> {
  const res = await fetch(url, {
    headers: { Range: `bytes=0-${MAGIC_HEAD_BYTES - 1}` },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    await res.body?.cancel().catch(() => undefined);
    return null;
  }
  const reader = res.body?.getReader();
  if (!reader) return null;
  const chunks: Buffer[] = [];
  let total = 0;
  try {
    while (total < MAGIC_HEAD_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(Buffer.from(value));
        total += value.byteLength;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  return Buffer.concat(chunks).subarray(0, MAGIC_HEAD_BYTES);
}

export const POST = apiRoute(async (request: Request) => {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (uploadMode() !== "blob" || !token) {
    return Response.json({ error: BLOB_NOT_CONFIGURED_ERROR }, { status: 503 });
  }
  const storeId = parseStoreId(token);
  if (!storeId) {
    return Response.json(
      { error: "BLOB_READ_WRITE_TOKEN is invalid. Reconnect the Vercel Blob store and redeploy." },
      { status: 503 },
    );
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const ops: BlobBatchOps = {
    host: blobHostForStore(storeId),
    readHead: readBlobHead,
    remove: async (urls) => {
      await del(urls, { token });
    },
  };

  const discard = discardSchema.safeParse(json);
  if (discard.success) {
    try {
      const removed = await discardBlobs(ops, discard.data.discard);
      return Response.json({ removed });
    } catch {
      return Response.json({ error: "Could not remove unused uploads." }, { status: 500 });
    }
  }

  const parsed = verifySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    return Response.json(await verifyBlobBatch(ops, parsed.data.files));
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Upload verification failed." },
      { status: 400 },
    );
  }
});
