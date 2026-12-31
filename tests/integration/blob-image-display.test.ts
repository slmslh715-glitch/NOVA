import { afterEach, describe, expect, it } from "vitest";
import { login, startApp, type RunningApp } from "../helpers/app";

const running: RunningApp[] = [];

const CREDENTIALS = { username: "tester", password: "blob-image-passphrase" };

async function start(): Promise<RunningApp> {
  const app = await startApp({ admin: CREDENTIALS });
  running.push(app);
  return app;
}

afterEach(async () => {
  while (running.length) await running.pop()!.stop();
});

// Matches the fake store token baked into the test build by tests/helpers/app.ts.
const STORE_HOST = "teststore123.public.blob.vercel-storage.com";
const OWN = `https://${STORE_HOST}`;
const COVER = `${OWN}/11111111-1111-4111-8111-111111111111.png`;
const GALLERY = `${OWN}/22222222-2222-4222-8222-222222222222.png`;
const EXTERNAL = "https://example.com/gallery-1.png";
const FOREIGN_BLOB = `https://otherstore.public.blob.vercel-storage.com/11111111-1111-4111-8111-111111111111.png`;
const LOOKALIKE = `https://${STORE_HOST}.evil.test/11111111-1111-4111-8111-111111111111.png`;

function optimized(url: string): RegExp {
  const encoded = encodeURIComponent(url).replace(/\./g, "\\.");
  return new RegExp(`/_next/image\\?url=${encoded}&(?:amp;)?w=`);
}

async function createProject(baseUrl: string, cookie: string): Promise<void> {
  const res = await fetch(`${baseUrl}/api/admin/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie, Origin: baseUrl },
    body: JSON.stringify({
      title: "Blob Cover Project",
      slug: "blob-cover-project",
      category: "Web Design",
      excerpt: "A project whose images live in this site's own Blob store.",
      content: "",
      cover: COVER,
      gallery: [GALLERY, EXTERNAL, FOREIGN_BLOB],
      tags: [],
      role: "",
      year: "2026",
      client: "",
      liveUrl: "",
      repoUrl: "",
      featured: false,
      published: true,
    }),
  });
  expect(res.status).toBe(201);
}

describe("image delivery for this site's Blob store", () => {
  it("renders own-store uploads through the Next image optimizer and leaves other hosts as plain img tags", async () => {
    const app = await start();
    const auth = await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password);
    expect(auth.status).toBe(200);
    await createProject(app.baseUrl, auth.cookie);

    const list = await fetch(`${app.baseUrl}/work`);
    expect(list.status).toBe(200);
    const listHtml = await list.text();
    expect(listHtml, "/work should optimize the own-store cover").toMatch(optimized(COVER));
    expect(listHtml, "/work should not point <img> directly at the own-store cover").not.toContain(`src="${COVER}"`);
    expect(listHtml).not.toContain(`_next/image?url=${encodeURIComponent(EXTERNAL)}`);

    const detail = await fetch(`${app.baseUrl}/work/blob-cover-project`);
    expect(detail.status).toBe(200);
    const detailHtml = await detail.text();
    expect(detailHtml, "cover should go through the optimizer").toMatch(optimized(COVER));
    expect(detailHtml, "own-store gallery image should go through the optimizer").toMatch(optimized(GALLERY));
    expect(detailHtml).not.toContain(`src="${COVER}"`);
    expect(detailHtml).not.toContain(`src="${GALLERY}"`);
    expect(detailHtml, "external image stays a plain img").toContain(`src="${EXTERNAL}"`);
    expect(detailHtml, "another Blob store stays a plain img").toContain(`src="${FOREIGN_BLOB}"`);
    expect(detailHtml).not.toContain(`_next/image?url=${encodeURIComponent(EXTERNAL)}`);
    expect(detailHtml).not.toContain(`_next/image?url=${encodeURIComponent(FOREIGN_BLOB)}`);
  });

  it("refuses to optimize hosts outside this site's Blob store", async () => {
    const app = await start();

    for (const url of [
      EXTERNAL,
      FOREIGN_BLOB,
      LOOKALIKE,
      COVER.replace("https://", "http://"),
    ]) {
      const res = await fetch(`${app.baseUrl}/_next/image?url=${encodeURIComponent(url)}&w=640&q=75`, {
        headers: { Accept: "image/webp,*/*" },
      });
      expect(res.status, `${url} must be rejected before any fetch`).toBe(400);
      await res.body?.cancel().catch(() => undefined);
    }
  });
});
