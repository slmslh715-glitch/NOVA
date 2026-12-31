import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { login, pngFile, removeDir, startApp, type RunningApp } from "../helpers/app";

const running: RunningApp[] = [];
const tempDirs = new Set<string>();

async function start(options: Parameters<typeof startApp>[0]): Promise<RunningApp> {
  const app = await startApp(options);
  running.push(app);
  return app;
}

function freshDataDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nova-upload-test-"));
  tempDirs.add(dir);
  return dir;
}

afterEach(async () => {
  while (running.length) await running.pop()!.stop();
  for (const dir of tempDirs) await removeDir(dir);
  tempDirs.clear();
});

const CREDENTIALS = { username: "tester", password: "upload-test-passphrase" };
const UUID = "11111111-1111-4111-8111-111111111111";
const FAKE_BLOB_TOKEN = "vercel_blob_rw_teststore123_fakekey";

function setCookieHeaders(res: Response): string[] {
  return typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
}

function jsonHeaders(cookie?: string, origin?: string): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (cookie) headers.Cookie = cookie;
  if (origin) headers.Origin = origin;
  return headers;
}

function decodeClientToken(clientToken: string): Record<string, unknown> {
  const encoded = clientToken.split("_")[4] ?? "";
  const [signature, payload] = Buffer.from(encoded, "base64").toString("utf8").split(".");
  expect(signature).toMatch(/^[0-9a-f]+$/);
  return JSON.parse(Buffer.from(payload ?? "", "base64").toString("utf8")) as Record<string, unknown>;
}

async function requestClientToken(
  baseUrl: string,
  cookie: string | null,
  pathname: unknown,
  origin: string = baseUrl,
): Promise<Response> {
  return fetch(`${baseUrl}/api/admin/upload/blob`, {
    method: "POST",
    headers: jsonHeaders(cookie ?? undefined, origin),
    body: JSON.stringify({
      type: "blob.generate-client-token",
      payload: { pathname, clientPayload: null, multipart: false },
    }),
  });
}

describe("upload storage modes", () => {
  it("refuses uploads explicitly on Vercel without BLOB_READ_WRITE_TOKEN and writes nothing to disk", async () => {
    const dataDir = freshDataDir();
    const app = await start({
      dataDir,
      admin: CREDENTIALS,
      env: {
        VERCEL: "1",
        TURSO_DATABASE_URL: pathToFileURL(path.join(dataDir, "nova.db")).href,
      },
    });

    const auth = await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password);
    expect(auth.status).toBe(200);
    const cookie = auth.cookie;

    const config = await fetch(`${app.baseUrl}/api/admin/upload`, { headers: { Cookie: cookie } });
    expect(config.status).toBe(200);
    const configBody = (await config.json()) as { mode?: string; error?: string };
    expect(configBody.mode).toBe("unavailable");
    expect(configBody.error).toContain("BLOB_READ_WRITE_TOKEN");

    const form = new FormData();
    form.append("files", pngFile("ok.png"));
    const uploadRes = await fetch(`${app.baseUrl}/api/admin/upload`, {
      method: "POST",
      headers: { Cookie: cookie },
      body: form,
    });
    expect(uploadRes.status).toBe(503);
    const uploadBody = (await uploadRes.json()) as { error?: string };
    expect(uploadBody.error).toContain("BLOB_READ_WRITE_TOKEN");
    expect(fs.existsSync(path.join(dataDir, "uploads"))).toBe(false);

    const blobRes = await requestClientToken(app.baseUrl, cookie, `${UUID}.png`);
    expect(blobRes.status).toBe(503);
    expect(((await blobRes.json()) as { error?: string }).error).toContain("BLOB_READ_WRITE_TOKEN");

    const verifyRes = await fetch(`${app.baseUrl}/api/admin/upload/verify`, {
      method: "POST",
      headers: jsonHeaders(cookie, app.baseUrl),
      body: JSON.stringify({
        files: [{ url: `https://teststore123.public.blob.vercel-storage.com/${UUID}.png`, name: "ok.png" }],
      }),
    });
    expect(verifyRes.status).toBe(503);
    expect(((await verifyRes.json()) as { error?: string }).error).toContain("BLOB_READ_WRITE_TOKEN");
  });

  it("keeps local disk storage outside Vercel", async () => {
    const app = await start({ admin: CREDENTIALS });
    const auth = await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password);
    expect(auth.status).toBe(200);

    const config = await fetch(`${app.baseUrl}/api/admin/upload`, { headers: { Cookie: auth.cookie } });
    expect(config.status).toBe(200);
    const body = (await config.json()) as { mode?: string; error?: string };
    expect(body.mode).toBe("local");
    expect(body.error).toBeUndefined();
  });

  it("requires a signed-in admin to read the upload config", async () => {
    const app = await start({ admin: CREDENTIALS });
    const res = await fetch(`${app.baseUrl}/api/admin/upload`);
    expect(res.status).toBe(401);
    const forged = await fetch(`${app.baseUrl}/api/admin/upload`, { headers: { Cookie: "nova_session=forged" } });
    expect(forged.status).toBe(401);
  });
});

describe("blob client uploads (offline, fake store token)", () => {
  async function startBlobApp(): Promise<{ app: RunningApp; cookie: string }> {
    const app = await start({ admin: CREDENTIALS, env: { BLOB_READ_WRITE_TOKEN: FAKE_BLOB_TOKEN } });
    const auth = await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password);
    expect(auth.status).toBe(200);
    return { app, cookie: auth.cookie };
  }

  it("reports blob mode to signed-in admins", async () => {
    const { app, cookie } = await startBlobApp();
    const config = await fetch(`${app.baseUrl}/api/admin/upload`, { headers: { Cookie: cookie } });
    expect(config.status).toBe(200);
    expect(((await config.json()) as { mode?: string }).mode).toBe("blob");
  });

  it("issues a client token limited to images, 12 MB, fixed pathname and no overwrite or callback", async () => {
    const { app, cookie } = await startBlobApp();
    const pathname = `${UUID}.png`;
    const res = await requestClientToken(app.baseUrl, cookie, pathname);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { type?: string; clientToken?: string };
    expect(body.type).toBe("blob.generate-client-token");
    expect(body.clientToken).toMatch(/^vercel_blob_client_teststore123_/);

    const payload = decodeClientToken(body.clientToken!);
    expect(payload.pathname).toBe(pathname);
    expect(payload.allowedContentTypes).toEqual(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);
    expect(payload.maximumSizeInBytes).toBe(12 * 1024 * 1024);
    expect(payload.addRandomSuffix).toBe(false);
    expect(payload.allowOverwrite).toBe(false);
    expect(payload.onUploadCompleted).toBeUndefined();
    expect(typeof payload.validUntil).toBe("number");
    expect(payload.validUntil as number).toBeGreaterThan(Date.now());
  });

  it("rejects pathnames that are not a UUID plus a supported image extension", async () => {
    const { app, cookie } = await startBlobApp();
    const bad = [
      "hello.png",
      `../${UUID}.png`,
      `folder/${UUID}.png`,
      `${UUID}.svg`,
      `${UUID}.PNG`,
      UUID,
      `UPPER-${UUID}.png`,
    ];
    for (const pathname of bad) {
      const res = await requestClientToken(app.baseUrl, cookie, pathname);
      expect(res.status, pathname).toBe(400);
      expect(((await res.json()) as { error?: string }).error).toBe("Invalid upload path.");
    }
  });

  it("refuses token requests without a session or from another origin", async () => {
    const { app, cookie } = await startBlobApp();

    const anonymous = await requestClientToken(app.baseUrl, null, `${UUID}.png`);
    expect(anonymous.status).toBe(401);
    expect(((await anonymous.json()) as { error?: string }).error).toBe("You need to sign in again.");

    const forged = await requestClientToken(app.baseUrl, "nova_session=forged", `${UUID}.png`);
    expect(forged.status).toBe(401);

    const crossOrigin = await requestClientToken(app.baseUrl, cookie, `${UUID}.png`, "https://evil.example");
    expect(crossOrigin.status).toBe(403);
    expect(((await crossOrigin.json()) as { error?: string }).error).toBe("Request origin not allowed.");
    expect(setCookieHeaders(crossOrigin)).toEqual([]);
  });

  it("does not treat an upload-completed webhook event as a token request", async () => {
    const { app, cookie } = await startBlobApp();
    const res = await fetch(`${app.baseUrl}/api/admin/upload/blob`, {
      method: "POST",
      headers: jsonHeaders(cookie, app.baseUrl),
      body: JSON.stringify({
        type: "blob.upload-completed",
        payload: { blob: { url: `https://teststore123.public.blob.vercel-storage.com/${UUID}.png` } },
      }),
    });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error?: string }).error).toBe("Invalid request.");
  });

  it("guards the verify route and rejects foreign urls without contacting storage", async () => {
    const { app, cookie } = await startBlobApp();
    const foreignUrl = `https://otherstore.public.blob.vercel-storage.com/${UUID}.png`;

    const anonymous = await fetch(`${app.baseUrl}/api/admin/upload/verify`, {
      method: "POST",
      headers: jsonHeaders(undefined, app.baseUrl),
      body: JSON.stringify({ files: [{ url: foreignUrl, name: "a.png" }] }),
    });
    expect(anonymous.status).toBe(401);

    const crossOrigin = await fetch(`${app.baseUrl}/api/admin/upload/verify`, {
      method: "POST",
      headers: jsonHeaders(cookie, "https://evil.example"),
      body: JSON.stringify({ files: [{ url: foreignUrl, name: "a.png" }] }),
    });
    expect(crossOrigin.status).toBe(403);

    const foreign = await fetch(`${app.baseUrl}/api/admin/upload/verify`, {
      method: "POST",
      headers: jsonHeaders(cookie, app.baseUrl),
      body: JSON.stringify({ files: [{ url: foreignUrl, name: "a.png" }] }),
    });
    expect(foreign.status).toBe(400);
    expect(((await foreign.json()) as { error?: string }).error).toBe(
      '"a.png" was not uploaded to this site\'s storage.',
    );

    const empty = await fetch(`${app.baseUrl}/api/admin/upload/verify`, {
      method: "POST",
      headers: jsonHeaders(cookie, app.baseUrl),
      body: JSON.stringify({ files: [] }),
    });
    expect(empty.status).toBe(400);

    const discardForeign = await fetch(`${app.baseUrl}/api/admin/upload/verify`, {
      method: "POST",
      headers: jsonHeaders(cookie, app.baseUrl),
      body: JSON.stringify({ discard: [foreignUrl, `https://teststore123.public.blob.vercel-storage.com/not-a-uuid.png`] }),
    });
    expect(discardForeign.status).toBe(200);
    expect(await discardForeign.json()).toEqual({ removed: 0 });
  });
});
