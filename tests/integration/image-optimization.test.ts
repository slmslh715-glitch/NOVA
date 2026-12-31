import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { login, startApp, type RunningApp } from "../helpers/app";

const running: RunningApp[] = [];

const CREDENTIALS = { username: "tester", password: "image-optimization-passphrase" };

async function start(): Promise<RunningApp> {
  const app = await startApp({ admin: CREDENTIALS });
  running.push(app);
  return app;
}

afterEach(async () => {
  while (running.length) await running.pop()!.stop();
});

const DEMO_DIR = fileURLToPath(new URL("../../public/demo", import.meta.url));
const OPTIMIZED = (name: string) => new RegExp(`/_next/image\\?url=%2Fdemo%2F${name}&(?:amp;)?w=`);

describe("image delivery for /demo assets", () => {
  it("renders the large demo covers through the Next image optimizer on /, /work and case studies", async () => {
    const app = await start();
    const largePngs = ["aster.png", "forma.png", "lumen.png"];

    for (const route of ["/", "/work"]) {
      const res = await fetch(`${app.baseUrl}${route}`);
      expect(res.status).toBe(200);
      const html = await res.text();
      for (const name of largePngs) {
        expect(html, `${route} should optimize /demo/${name}`).toMatch(OPTIMIZED(name));
        expect(html, `${route} should not point <img> directly at /demo/${name}`).not.toContain(`src="/demo/${name}"`);
      }
      expect(html).toContain("srcSet=");
      expect(html).toMatch(/sizes="/);
    }

    const detail = await fetch(`${app.baseUrl}/work/aster-fashion-app`);
    expect(detail.status).toBe(200);
    const detailHtml = await detail.text();
    expect(detailHtml).toMatch(OPTIMIZED("aster.png"));
    expect(detailHtml).not.toContain('src="/demo/aster.png"');

    const nextProject = await fetch(`${app.baseUrl}/work/forma-design-system`);
    expect(nextProject.status).toBe(200);
    expect(await nextProject.text()).toMatch(OPTIMIZED("forma.png"));
  });

  it("keeps the original /demo files reachable at their unchanged URLs", async () => {
    const app = await start();

    for (const name of ["aster.png", "forma.png", "lumen.png", "pulse.jpg", "mindblown.jpg", "pando.jpg"]) {
      const file = path.join(DEMO_DIR, name);
      const size = fs.statSync(file).size;
      const res = await fetch(`${app.baseUrl}/demo/${name}`);
      expect(res.status, `/demo/${name} must still be served`).toBe(200);
      const body = await res.arrayBuffer();
      expect(body.byteLength).toBe(size);
    }
  });

  it("serves a much smaller WebP from the optimizer than the original PNG", async () => {
    const app = await start();
    const originalSize = fs.statSync(path.join(DEMO_DIR, "aster.png")).size;

    const res = await fetch(`${app.baseUrl}/_next/image?url=%2Fdemo%2Faster.png&w=640&q=75`, {
      headers: { Accept: "image/webp,*/*" },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/webp");
    const optimized = await res.arrayBuffer();
    expect(optimized.byteLength).toBeGreaterThan(1000);
    expect(optimized.byteLength).toBeLessThan(300 * 1024);
    expect(optimized.byteLength).toBeLessThan(originalSize / 5);
  });

  it("leaves admin-entered external cover URLs as plain img tags", async () => {
    const app = await start();
    const auth = await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password);
    expect(auth.status).toBe(200);

    const created = await fetch(`${app.baseUrl}/api/admin/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: auth.cookie, Origin: app.baseUrl },
      body: JSON.stringify({
        title: "External Cover Project",
        slug: "external-cover",
        category: "Web Design",
        excerpt: "A project whose cover lives on another host.",
        content: "",
        cover: "https://example.com/shot.png",
        gallery: ["https://example.com/gallery-1.png"],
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
    expect(created.status).toBe(201);

    const list = await fetch(`${app.baseUrl}/work`);
    expect(list.status).toBe(200);
    const listHtml = await list.text();
    expect(listHtml).toContain('src="https://example.com/shot.png"');
    expect(listHtml).not.toContain("_next/image?url=https");

    const detail = await fetch(`${app.baseUrl}/work/external-cover`);
    expect(detail.status).toBe(200);
    const detailHtml = await detail.text();
    expect(detailHtml).toContain('src="https://example.com/shot.png"');
    expect(detailHtml).toContain('src="https://example.com/gallery-1.png"');
    expect(detailHtml).not.toContain("_next/image?url=https");
  });
});
