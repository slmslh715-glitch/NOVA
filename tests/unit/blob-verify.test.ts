import { describe, expect, it } from "vitest";
import {
  blobHostForStore,
  discardBlobs,
  isOwnBlobUrl,
  parseStoreId,
  verifyBlobBatch,
  type BlobBatchOps,
} from "@/lib/blobUpload";
import { detectImage, isUploadPathname } from "@/lib/image";

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const FAKE = Buffer.from("this is not an image at all, just text pretending to be a png");

const STORE = "teststore123";
const HOST = blobHostForStore(STORE);
const UUID_A = "11111111-1111-4111-8111-111111111111";
const UUID_B = "22222222-2222-4222-8222-222222222222";
const urlFor = (pathname: string, host = HOST) => `https://${host}/${pathname}`;

function makeOps(heads: Record<string, Buffer | null>, throwFor: string[] = []) {
  const removed: string[][] = [];
  const ops: BlobBatchOps = {
    host: HOST,
    readHead: async (url) => {
      if (throwFor.includes(url)) throw new Error("network down");
      return heads[url] ?? null;
    },
    remove: async (urls) => {
      removed.push([...urls]);
    },
  };
  return { ops, removed };
}

describe("detectImage", () => {
  it("recognises every supported format from its magic bytes", () => {
    expect(detectImage(TINY_PNG)?.ext).toBe("png");
    expect(detectImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))?.ext).toBe("jpg");
    expect(detectImage(Buffer.from("GIF89a0000000000"))?.ext).toBe("gif");
    expect(detectImage(Buffer.from("GIF87a0000000000"))?.ext).toBe("gif");
    expect(detectImage(Buffer.from("RIFF0000WEBPVP8 "))?.ext).toBe("webp");
    expect(detectImage(Buffer.from("\x00\x00\x00\x18ftypavif0000"))?.ext).toBe("avif");
  });

  it("rejects text, unknown brands and short buffers", () => {
    expect(detectImage(FAKE)).toBeNull();
    expect(detectImage(Buffer.from("\x00\x00\x00\x18ftypmp420000"))).toBeNull();
    expect(detectImage(Buffer.from("PNG"))).toBeNull();
  });
});

describe("isUploadPathname", () => {
  it("accepts a lowercase UUID with a supported extension", () => {
    for (const ext of ["jpg", "png", "webp", "gif", "avif"]) {
      expect(isUploadPathname(`${UUID_A}.${ext}`)).toBe(true);
    }
  });

  it("rejects other names, folders, traversal and unsupported extensions", () => {
    const bad = [
      "hello.png",
      "Pulse.jpg",
      `${UUID_A}.svg`,
      `${UUID_A}.PNG`,
      `${UUID_A}.jpeg`,
      `${UUID_A}`,
      `folder/${UUID_A}.png`,
      `../${UUID_A}.png`,
      `${UUID_A}.png/`,
      `${UUID_A}.pngx`,
      "AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA.png",
      "",
    ];
    for (const name of bad) expect(isUploadPathname(name), name).toBe(false);
  });
});

describe("store id and host", () => {
  it("parses the store id from a read-write token", () => {
    expect(parseStoreId("vercel_blob_rw_teststore123_fakekey")).toBe("teststore123");
    expect(parseStoreId("vercel_blob_rw_my-store_1_key")).toBe("my-store");
  });

  it("returns null for missing or malformed tokens", () => {
    expect(parseStoreId(undefined)).toBeNull();
    expect(parseStoreId("")).toBeNull();
    expect(parseStoreId("nope")).toBeNull();
    expect(parseStoreId("vercel_blob_rw__key")).toBeNull();
    expect(parseStoreId("vercel_blob_rw_bad.store_key")).toBeNull();
  });

  it("builds the public host for the store", () => {
    expect(blobHostForStore(STORE)).toBe("teststore123.public.blob.vercel-storage.com");
    expect(blobHostForStore("ABC123")).toBe("abc123.public.blob.vercel-storage.com");
  });
});

describe("isOwnBlobUrl", () => {
  it("accepts a public URL from this store with an upload pathname", () => {
    expect(isOwnBlobUrl(urlFor(`${UUID_A}.png`), HOST)).toBe(true);
    expect(isOwnBlobUrl(urlFor(`${UUID_A}.png`, "TESTSTORE123.public.blob.vercel-storage.com"), HOST)).toBe(true);
  });

  it("rejects other hosts, schemes, ports, credentials and query strings", () => {
    const bad = [
      urlFor(`${UUID_A}.png`, "otherstore.public.blob.vercel-storage.com"),
      urlFor(`${UUID_A}.png`, "teststore123.public.blob.vercel-storage.com.evil.test"),
      urlFor(`${UUID_A}.png`, "evil.test"),
      `http://${HOST}/${UUID_A}.png`,
      `https://${HOST}:8443/${UUID_A}.png`,
      `https://user:pass@${HOST}/${UUID_A}.png`,
      `${urlFor(`${UUID_A}.png`)}?download=1`,
      `${urlFor(`${UUID_A}.png`)}#frag`,
      `https://${HOST}/folder/${UUID_A}.png`,
      `https://${HOST}/${UUID_A}.txt`,
      `https://${HOST}/hello.png`,
      "/media/file.png",
      "not a url",
    ];
    for (const url of bad) expect(isOwnBlobUrl(url, HOST), url).toBe(false);
  });
});

describe("verifyBlobBatch", () => {
  it("returns the urls when every blob carries a valid image signature", async () => {
    const first = urlFor(`${UUID_A}.png`);
    const second = urlFor(`${UUID_B}.png`);
    const { ops, removed } = makeOps({ [first]: TINY_PNG, [second]: TINY_PNG });

    const result = await verifyBlobBatch(ops, [
      { url: first, name: "a.png" },
      { url: second, name: "b.png" },
    ]);

    expect(result.urls).toEqual([first, second]);
    expect(removed).toEqual([]);
  });

  it("deletes the whole batch when one file is not an image", async () => {
    const good = urlFor(`${UUID_A}.png`);
    const bad = urlFor(`${UUID_B}.png`);
    const { ops, removed } = makeOps({ [good]: TINY_PNG, [bad]: FAKE });

    await expect(
      verifyBlobBatch(ops, [
        { url: good, name: "good.png" },
        { url: bad, name: "traitor.png" },
      ]),
    ).rejects.toThrow('"traitor.png" is not a supported image');

    expect(removed).toEqual([[good, bad]]);
  });

  it("still deletes already-checked files when the first file is rejected", async () => {
    const bad = urlFor(`${UUID_A}.png`);
    const good = urlFor(`${UUID_B}.png`);
    const { ops, removed } = makeOps({ [bad]: FAKE, [good]: TINY_PNG });

    await expect(
      verifyBlobBatch(ops, [
        { url: bad, name: "bad.png" },
        { url: good, name: "good.png" },
      ]),
    ).rejects.toThrow('"bad.png" is not a supported image');

    expect(removed).toEqual([[bad, good]]);
  });

  it("treats an unreadable blob as invalid and cleans the batch", async () => {
    const good = urlFor(`${UUID_A}.png`);
    const missing = urlFor(`${UUID_B}.png`);
    const { ops, removed } = makeOps({ [good]: TINY_PNG, [missing]: null });

    await expect(
      verifyBlobBatch(ops, [
        { url: good, name: "good.png" },
        { url: missing, name: "gone.png" },
      ]),
    ).rejects.toThrow('"gone.png" is not a supported image');

    expect(removed).toEqual([[good, missing]]);
  });

  it("treats a failed read as invalid and cleans the batch", async () => {
    const first = urlFor(`${UUID_A}.png`);
    const second = urlFor(`${UUID_B}.png`);
    const { ops, removed } = makeOps({ [first]: TINY_PNG, [second]: TINY_PNG }, [second]);

    await expect(
      verifyBlobBatch(ops, [
        { url: first, name: "a.png" },
        { url: second, name: "b.png" },
      ]),
    ).rejects.toThrow('"b.png" is not a supported image');

    expect(removed).toEqual([[first, second]]);
  });

  it("rejects a foreign url without reading or deleting anything", async () => {
    const foreign = urlFor(`${UUID_A}.png`, "otherstore.public.blob.vercel-storage.com");
    const { ops, removed } = makeOps({});

    await expect(verifyBlobBatch(ops, [{ url: foreign, name: "a.png" }])).rejects.toThrow(
      '"a.png" was not uploaded to this site\'s storage.',
    );
    expect(removed).toEqual([]);
  });

  it("deletes only its own urls when a batch mixes own and foreign urls", async () => {
    const own = urlFor(`${UUID_A}.png`);
    const foreign = urlFor(`${UUID_B}.png`, "otherstore.public.blob.vercel-storage.com");
    const { ops, removed } = makeOps({ [own]: TINY_PNG });

    await expect(
      verifyBlobBatch(ops, [
        { url: own, name: "own.png" },
        { url: foreign, name: "foreign.png" },
      ]),
    ).rejects.toThrow('"foreign.png" was not uploaded to this site\'s storage.');
    expect(removed).toEqual([[own]]);
  });
});

describe("discardBlobs", () => {
  it("deletes only urls that belong to this store", async () => {
    const own = urlFor(`${UUID_A}.png`);
    const foreign = urlFor(`${UUID_B}.png`, "otherstore.public.blob.vercel-storage.com");
    const { ops, removed } = makeOps({});

    const count = await discardBlobs(ops, [own, foreign, "https://evil.test/x.png"]);

    expect(count).toBe(1);
    expect(removed).toEqual([[own]]);
  });

  it("does not call remove when nothing belongs to this store", async () => {
    const { ops, removed } = makeOps({});
    expect(await discardBlobs(ops, ["https://evil.test/x.png"])).toBe(0);
    expect(removed).toEqual([]);
  });
});
