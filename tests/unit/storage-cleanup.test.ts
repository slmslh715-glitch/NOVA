import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { removeDir } from "../helpers/app";

const UUID = "11111111-1111-4111-8111-111111111111";

describe("deleteStoredFiles", () => {
  let dir: string;
  let uploadsDir: string;
  let deleteStoredFiles: (urls: string[]) => Promise<void>;

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "nova-storage-unit-"));
    uploadsDir = path.join(dir, "uploads");
    fs.mkdirSync(uploadsDir, { recursive: true });
    process.env.DATA_DIR = dir;
    delete process.env.BLOB_READ_WRITE_TOKEN;
    ({ deleteStoredFiles } = await import("@/lib/storage"));
  });

  afterAll(async () => {
    delete process.env.DATA_DIR;
    await removeDir(dir);
  });

  it("removes a local uploaded file by its /media url", async () => {
    const file = path.join(uploadsDir, `${UUID}.png`);
    fs.writeFileSync(file, "bytes");

    await deleteStoredFiles([`/media/${UUID}.png`]);

    expect(fs.existsSync(file)).toBe(false);
  });

  it("never touches files outside the uploads folder or foreign urls", async () => {
    const outside = path.join(dir, "nova.db");
    fs.writeFileSync(outside, "keep me");

    await deleteStoredFiles([
      "/media/../nova.db",
      `/media/${UUID}.png/../../nova.db`,
      "/media/not-a-uuid.png",
      "https://evil.example/x.png",
      `https://otherstore.public.blob.vercel-storage.com/${UUID}.png`,
    ]);

    expect(fs.readFileSync(outside, "utf8")).toBe("keep me");
  });

  it("ignores files that are already gone", async () => {
    await expect(deleteStoredFiles(["/media/22222222-2222-4222-8222-222222222222.png"])).resolves.toBeUndefined();
  });

  it("does not contact blob storage when no token is configured", async () => {
    await expect(
      deleteStoredFiles([`https://teststore123.public.blob.vercel-storage.com/${UUID}.png`]),
    ).resolves.toBeUndefined();
  });
});
