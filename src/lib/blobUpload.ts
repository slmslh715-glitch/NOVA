import { detectImage, isUploadPathname, notSupportedImage } from "./image";

export function parseStoreId(token: string | undefined): string | null {
  if (!token) return null;
  const [, , , storeId = ""] = token.split("_");
  return /^[A-Za-z0-9-]+$/.test(storeId) ? storeId : null;
}

export function blobHostForStore(storeId: string): string {
  return `${storeId.toLowerCase()}.public.blob.vercel-storage.com`;
}

export function isOwnBlobUrl(url: string, host: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  if (parsed.hostname !== host.toLowerCase()) return false;
  if (parsed.port || parsed.username || parsed.password) return false;
  if (parsed.search || parsed.hash) return false;
  const pathname = parsed.pathname.replace(/^\//, "");
  return isUploadPathname(pathname);
}

export type BlobBatchOps = {
  host: string;
  /** Reads the first bytes of a public blob, or null when it cannot be read. */
  readHead: (url: string) => Promise<Buffer | null>;
  remove: (urls: string[]) => Promise<void>;
};

export type UploadedItem = { url: string; name: string };

/**
 * Checks every uploaded blob in a batch by its magic bytes. If any item is not
 * an image (or does not belong to this store), the whole batch is deleted
 * before the error is thrown so no orphan file is left behind.
 */
export async function verifyBlobBatch(ops: BlobBatchOps, items: UploadedItem[]): Promise<{ urls: string[] }> {
  const ownUrls = items.filter((item) => isOwnBlobUrl(item.url, ops.host)).map((item) => item.url);
  const fail = async (message: string): Promise<never> => {
    if (ownUrls.length) await ops.remove(ownUrls).catch(() => undefined);
    throw new Error(message);
  };

  for (const item of items) {
    if (!isOwnBlobUrl(item.url, ops.host)) {
      return fail(`"${item.name}" was not uploaded to this site's storage.`);
    }
    const head = await ops.readHead(item.url).catch(() => null);
    if (!head || !detectImage(head)) {
      return fail(notSupportedImage(item.name));
    }
  }
  return { urls: items.map((item) => item.url) };
}

/** Deletes only URLs that belong to this store; anything foreign is ignored. */
export async function discardBlobs(ops: BlobBatchOps, urls: string[]): Promise<number> {
  const own = urls.filter((url) => isOwnBlobUrl(url, ops.host));
  if (own.length) await ops.remove(own);
  return own.length;
}
