import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { FAKE_PNG, TINY_PNG, login, pngFile, removeDir, startApp, type RunningApp } from "../helpers/app";

const running: RunningApp[] = [];
const tempDirs = new Set<string>();

async function start(options: Parameters<typeof startApp>[0]): Promise<RunningApp> {
  const app = await startApp(options);
  running.push(app);
  return app;
}

function freshDataDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nova-upload-local-"));
  tempDirs.add(dir);
  return dir;
}

afterEach(async () => {
  while (running.length) await running.pop()!.stop();
  for (const dir of tempDirs) await removeDir(dir);
  tempDirs.clear();
});

const CREDENTIALS = { username: "tester", password: "local-upload-passphrase" };
const MAX_FILE_BYTES = 12 * 1024 * 1024;

function uploadsIn(dataDir: string): string[] {
  const dir = path.join(dataDir, "uploads");
  return fs.existsSync(dir) ? fs.readdirSync(dir) : [];
}

async function startLocal(): Promise<{ app: RunningApp; dataDir: string; cookie: string }> {
  const dataDir = freshDataDir();
  const app = await start({ dataDir, admin: CREDENTIALS });
  const auth = await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password);
  expect(auth.status).toBe(200);
  return { app, dataDir, cookie: auth.cookie };
}

function postFiles(
  baseUrl: string,
  cookie: string | null,
  files: File[],
  origin?: string,
): Promise<Response> {
  const form = new FormData();
  for (const file of files) form.append("files", file);
  const headers: Record<string, string> = {};
  if (cookie) headers.Cookie = cookie;
  if (origin) headers.Origin = origin;
  return fetch(`${baseUrl}/api/admin/upload`, { method: "POST", headers, body: form });
}

describe("local multipart uploads", () => {
  it("leaves no orphan file behind when one file in a mixed batch is rejected", async () => {
    const { app, dataDir, cookie } = await startLocal();

    const res = await postFiles(app.baseUrl, cookie, [pngFile("ok.png"), pngFile("disguised.png", FAKE_PNG)]);

    expect(res.status).toBe(400);
    expect(((await res.json()) as { error?: string }).error).toBe(
      '"disguised.png" is not a supported image. Use JPG, PNG, WebP, GIF or AVIF.',
    );
    expect(uploadsIn(dataDir)).toEqual([]);
  });

  it("saves a valid batch under /media and serves the exact bytes", async () => {
    const { app, dataDir, cookie } = await startLocal();

    const res = await postFiles(app.baseUrl, cookie, [pngFile("a.png"), pngFile("b.png")]);
    expect(res.status).toBe(200);
    const { urls } = (await res.json()) as { urls: string[] };
    expect(urls).toHaveLength(2);
    for (const url of urls) expect(url).toMatch(/^\/media\/[0-9a-f-]{36}\.png$/);
    expect(new Set(urls).size).toBe(2);
    expect(uploadsIn(dataDir).sort()).toEqual(urls.map((url) => url.replace("/media/", "")).sort());

    const served = await fetch(`${app.baseUrl}${urls[0]}`);
    expect(served.status).toBe(200);
    expect(served.headers.get("content-type")).toBe("image/png");
    expect(served.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Buffer.from(await served.arrayBuffer()).equals(TINY_PNG)).toBe(true);
  });

  it("rejects an oversized file without saving the valid files that came before it", async () => {
    const { app, dataDir, cookie } = await startLocal();
    const oversized = Buffer.alloc(MAX_FILE_BYTES + 1, 0);
    TINY_PNG.copy(oversized);

    const res = await postFiles(app.baseUrl, cookie, [pngFile("small.png"), pngFile("huge.png", oversized)]);

    expect(res.status).toBe(400);
    expect(((await res.json()) as { error?: string }).error).toBe('"huge.png" is larger than 12 MB.');
    expect(uploadsIn(dataDir)).toEqual([]);
  });

  it("rejects more than 12 files in one batch without saving anything", async () => {
    const { app, dataDir, cookie } = await startLocal();
    const files = Array.from({ length: 13 }, (_, i) => pngFile(`img-${i}.png`));

    const res = await postFiles(app.baseUrl, cookie, files);

    expect(res.status).toBe(400);
    expect(((await res.json()) as { error?: string }).error).toBe("Upload up to 12 images at a time.");
    expect(uploadsIn(dataDir)).toEqual([]);
  });

  it("rejects a batch that only contains empty files", async () => {
    const { app, dataDir, cookie } = await startLocal();

    const res = await postFiles(app.baseUrl, cookie, [pngFile("empty.png", Buffer.alloc(0))]);

    expect(res.status).toBe(400);
    expect(((await res.json()) as { error?: string }).error).toBe("No valid images received.");
    expect(uploadsIn(dataDir)).toEqual([]);
  });

  it("requires a signed-in admin from the same origin", async () => {
    const { app, dataDir, cookie } = await startLocal();

    const anonymous = await postFiles(app.baseUrl, null, [pngFile("a.png")]);
    expect(anonymous.status).toBe(401);

    const crossOrigin = await postFiles(app.baseUrl, cookie, [pngFile("a.png")], "https://evil.example");
    expect(crossOrigin.status).toBe(403);

    expect(uploadsIn(dataDir)).toEqual([]);
  });
});
