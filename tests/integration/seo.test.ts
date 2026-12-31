import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { login, startApp, type RunningApp } from "../helpers/app";

const CREDENTIALS = { username: "tester", password: "seo-passphrase" };

let app: RunningApp;

beforeAll(async () => {
  app = await startApp({ admin: CREDENTIALS });
});

afterAll(async () => {
  await app.stop();
});

function tags(html: string, tagName: string): Array<Record<string, string>> {
  const matches = html.match(new RegExp(`<${tagName}\\b[^>]*>`, "gi")) ?? [];
  return matches.map((tag) => {
    const attrs: Record<string, string> = {};
    for (const m of tag.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) attrs[m[1].toLowerCase()] = m[2];
    return attrs;
  });
}

function metaContent(html: string, key: string): string | null {
  for (const attrs of tags(html, "meta")) {
    if (attrs.name === key || attrs.property === key) return attrs.content ?? "";
  }
  return null;
}

function canonicalHref(html: string): string | null {
  for (const attrs of tags(html, "link")) {
    if ((attrs.rel ?? "").split(/\s+/).includes("canonical")) return attrs.href ?? null;
  }
  return null;
}

function jsonLdBlocks(html: string): unknown[] {
  const blocks = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  return blocks.map((m) => JSON.parse(m[1]));
}

function jsonLdNodes(html: string): Array<Record<string, unknown>> {
  const nodes: Array<Record<string, unknown>> = [];
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (value && typeof value === "object") {
      const obj = value as Record<string, unknown>;
      if ("@graph" in obj) visit(obj["@graph"]);
      if (obj["@type"]) nodes.push(obj);
      if (obj.author) visit(obj.author);
      if (obj.itemListElement) visit(obj.itemListElement);
    }
  };
  for (const block of jsonLdBlocks(html)) visit(block);
  return nodes;
}

function jsonLdTypes(html: string): string[] {
  return jsonLdNodes(html).flatMap((node) => (Array.isArray(node["@type"]) ? (node["@type"] as string[]) : [String(node["@type"])]));
}

function pathOf(url: string | null): string {
  expect(url, "expected a URL").not.toBeNull();
  return new URL(url!).pathname;
}

async function createProject(cookie: string, slug: string, published: boolean): Promise<void> {
  const res = await fetch(`${app.baseUrl}/api/admin/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie, Origin: app.baseUrl },
    body: JSON.stringify({
      title: `Project ${slug}`,
      slug,
      category: "Web Design",
      excerpt: "SEO fixture.",
      content: "",
      cover: null,
      gallery: [],
      tags: [],
      role: "",
      year: "2026",
      client: "",
      liveUrl: "",
      repoUrl: "",
      featured: false,
      published,
    }),
  });
  expect(res.status).toBe(201);
}

describe("SEO", () => {
  it("robots.txt disallows admin and API routes and points to the sitemap", async () => {
    const res = await fetch(`${app.baseUrl}/robots.txt`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type") ?? "").toContain("text/plain");
    const text = await res.text();

    expect(text).toMatch(/^User-Agent: \*$/m);
    expect(text).toMatch(/^Allow: \/$/m);
    expect(text).toMatch(/^Disallow: \/admin$/m);
    expect(text).toMatch(/^Disallow: \/api$/m);

    const sitemapLine = text.match(/^Sitemap: (.+)$/m);
    expect(sitemapLine, "Sitemap line").not.toBeNull();
    expect(pathOf(sitemapLine![1].trim())).toBe("/sitemap.xml");
  });

  it("sitemap.xml lists published pages and projects only", async () => {
    const session = await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password);
    expect(session.status).toBe(200);
    await createProject(session.cookie, "seo-hidden-draft", false);

    const res = await fetch(`${app.baseUrl}/sitemap.xml`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type") ?? "").toMatch(/xml/);
    const xml = await res.text();

    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    expect(locs).toContain("/");
    expect(locs).toContain("/work");
    expect(locs).toContain("/work/pulse-health-app");
    expect(locs.some((p) => p.includes("seo-hidden-draft")), "draft must stay out of the sitemap").toBe(false);
    expect(new Set(locs).size, "no duplicate URLs").toBe(locs.length);

    const draftPage = await fetch(`${app.baseUrl}/work/seo-hidden-draft`);
    expect(draftPage.status).toBe(404);
  });

  it("home page has canonical, Open Graph, Twitter and structured data", async () => {
    const res = await fetch(`${app.baseUrl}/`);
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(pathOf(canonicalHref(html))).toBe("/");
    expect(metaContent(html, "og:title")).toContain("NOVA");
    expect(metaContent(html, "og:description")).toBeTruthy();
    expect(metaContent(html, "og:type")).toBe("website");
    expect(pathOf(metaContent(html, "og:url"))).toBe("/");
    expect(metaContent(html, "og:image")).toBeTruthy();
    expect(metaContent(html, "twitter:card")).toBe("summary_large_image");
    expect(metaContent(html, "twitter:title")).toContain("NOVA");
    expect(metaContent(html, "twitter:description")).toBeTruthy();
    expect(metaContent(html, "twitter:image")).toBeTruthy();

    expect(jsonLdBlocks(html).length).toBeGreaterThan(0);
    const types = jsonLdTypes(html);
    expect(types).toContain("Person");
    expect(types).toContain("WebSite");
    const person = jsonLdNodes(html).find((node) => node["@type"] === "Person");
    expect(person?.name).toBe("NOVA");
  });

  it("serves the social preview image referenced by og:image", async () => {
    const html = await (await fetch(`${app.baseUrl}/`)).text();
    const ogImage = metaContent(html, "og:image");
    expect(ogImage).toBeTruthy();
    const url = new URL(ogImage!, app.baseUrl);

    const res = await fetch(`${app.baseUrl}${url.pathname}${url.search}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type") ?? "").toContain("image/png");
    const bytes = Buffer.from(await res.arrayBuffer());
    expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(bytes.length).toBeGreaterThan(1000);
  });

  it("work listing page has a self-canonical and social metadata", async () => {
    const res = await fetch(`${app.baseUrl}/work`);
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(pathOf(canonicalHref(html))).toBe("/work");
    expect(metaContent(html, "og:title")).toContain("Work");
    expect(metaContent(html, "og:description")).toBeTruthy();
    expect(pathOf(metaContent(html, "og:url"))).toBe("/work");
    expect(metaContent(html, "og:image")).toBeTruthy();
    expect(metaContent(html, "twitter:card")).toBe("summary_large_image");
    expect(metaContent(html, "twitter:title")).toContain("Work");
    expect(metaContent(html, "twitter:image")).toBeTruthy();

    const types = jsonLdTypes(html);
    expect(types).toContain("CollectionPage");
    expect(types).toContain("BreadcrumbList");
  });

  it("project page has canonical, social metadata, cover image and JSON-LD", async () => {
    const res = await fetch(`${app.baseUrl}/work/pulse-health-app`);
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(pathOf(canonicalHref(html))).toBe("/work/pulse-health-app");
    expect(metaContent(html, "og:title")).toContain("Pulse");
    expect(metaContent(html, "og:description")).toBeTruthy();
    expect(pathOf(metaContent(html, "og:url"))).toBe("/work/pulse-health-app");
    expect(metaContent(html, "og:image")).toContain("/demo/pulse.jpg");
    expect(metaContent(html, "twitter:card")).toBe("summary_large_image");
    expect(metaContent(html, "twitter:title")).toContain("Pulse");
    expect(metaContent(html, "twitter:image")).toContain("/demo/pulse.jpg");

    const nodes = jsonLdNodes(html);
    const work = nodes.find((node) => node["@type"] === "CreativeWork");
    expect(work).toBeTruthy();
    expect(work?.name).toContain("Pulse");
    expect(String(work?.url)).toContain("/work/pulse-health-app");

    const breadcrumbs = nodes.find((node) => node["@type"] === "BreadcrumbList");
    expect(breadcrumbs).toBeTruthy();
    const items = breadcrumbs!.itemListElement as Array<Record<string, unknown>>;
    expect(items.map((item) => item.position)).toEqual([1, 2, 3]);
    expect(items.map((item) => item.name)).toEqual(["Home", "Work", expect.stringContaining("Pulse")]);
  });

  it("unknown project page has no canonical, og:url or structured data", async () => {
    const res = await fetch(`${app.baseUrl}/work/seo-does-not-exist`);
    expect(res.status).toBe(404);
    const html = await res.text();

    expect(canonicalHref(html)).toBeNull();
    expect(metaContent(html, "og:url")).toBeNull();
    expect(jsonLdBlocks(html)).toEqual([]);
  });

  it("marks every admin page noindex in the HTML and the response headers", async () => {
    const loginPage = await fetch(`${app.baseUrl}/admin/login`);
    expect(loginPage.status).toBe(200);
    const loginHtml = await loginPage.text();
    const loginRobots = metaContent(loginHtml, "robots") ?? "";
    expect(loginRobots).toContain("noindex");
    expect(loginRobots).toContain("nofollow");
    expect(loginPage.headers.get("x-robots-tag") ?? "").toContain("noindex");

    const session = await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password);
    expect(session.status).toBe(200);
    for (const path of ["/admin", "/admin/projects", "/admin/projects/new", "/admin/messages", "/admin/settings"]) {
      const res = await fetch(`${app.baseUrl}${path}`, { headers: { Cookie: session.cookie }, redirect: "manual" });
      expect(res.status, `${path} status`).toBe(200);
      const html = await res.text();
      const robots = metaContent(html, "robots") ?? "";
      expect(robots, `${path} meta robots`).toContain("noindex");
      expect(robots, `${path} meta robots`).toContain("nofollow");
      expect(res.headers.get("x-robots-tag") ?? "", `${path} header`).toContain("noindex");
    }

    const publicPage = await fetch(`${app.baseUrl}/`);
    expect(publicPage.headers.get("x-robots-tag")).toBeNull();
  });
});
