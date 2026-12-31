import { describe, expect, it } from "vitest";
import { ownBlobHost } from "@/lib/blobHost";

type Env = Record<string, string | undefined>;

describe("ownBlobHost", () => {
  it("builds the public Blob host from BLOB_STORE_ID", () => {
    expect(ownBlobHost({ BLOB_STORE_ID: "abc123" } as Env)).toBe("abc123.public.blob.vercel-storage.com");
    expect(ownBlobHost({ BLOB_STORE_ID: "store_Abc123" } as Env)).toBe("abc123.public.blob.vercel-storage.com");
  });

  it("falls back to the store id embedded in BLOB_READ_WRITE_TOKEN", () => {
    expect(ownBlobHost({ BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_TESTSTORE123_fakekey" } as Env)).toBe(
      "teststore123.public.blob.vercel-storage.com",
    );
  });

  it("prefers BLOB_STORE_ID when both are present and ignores an invalid store id", () => {
    expect(
      ownBlobHost({ BLOB_STORE_ID: "store_pref", BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_fallback_fakekey" } as Env),
    ).toBe("pref.public.blob.vercel-storage.com");
    expect(
      ownBlobHost({ BLOB_STORE_ID: "bad.store", BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_fallback_fakekey" } as Env),
    ).toBe("fallback.public.blob.vercel-storage.com");
  });

  it("returns null when no valid store is configured", () => {
    expect(ownBlobHost({} as Env)).toBeNull();
    expect(ownBlobHost({ BLOB_STORE_ID: "" } as Env)).toBeNull();
    expect(ownBlobHost({ BLOB_STORE_ID: "store_" } as Env)).toBeNull();
    expect(ownBlobHost({ BLOB_READ_WRITE_TOKEN: "nope" } as Env)).toBeNull();
    expect(ownBlobHost({ BLOB_READ_WRITE_TOKEN: "vercel_blob_rw__key" } as Env)).toBeNull();
  });
});
