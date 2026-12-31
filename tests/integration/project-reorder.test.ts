import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { login, startApp, type RunningApp } from "../helpers/app";

const CREDENTIALS = { username: "tester", password: "reorder-passphrase" };

let app: RunningApp;
let cookie = "";

beforeAll(async () => {
  app = await startApp({ admin: CREDENTIALS });
  const session = await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password);
  expect(session.status).toBe(200);
  cookie = session.cookie;
});

afterAll(async () => {
  await app.stop();
});

type Row = { id: number; slug: string };

async function createProject(slug: string): Promise<number> {
  const res = await fetch(`${app.baseUrl}/api/admin/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie, Origin: app.baseUrl },
    body: JSON.stringify({
      title: `Project ${slug}`,
      slug,
      category: "Web Design",
      excerpt: "Reorder fixture.",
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
      published: true,
    }),
  });
  expect(res.status).toBe(201);
  const data = (await res.json()) as { project: { id: number } };
  return data.project.id;
}

function parseAdminRows(html: string): Row[] {
  const rows: Row[] = [];
  for (const chunk of html.split(/<tr\b/).slice(1)) {
    const idMatch = chunk.match(/\/admin\/projects\/(\d+)"/);
    const slugMatch = chunk.match(/href="\/work\/([a-z0-9-]+)"/);
    if (idMatch && slugMatch) rows.push({ id: Number(idMatch[1]), slug: slugMatch[1] });
  }
  return rows;
}

async function adminRows(): Promise<Row[]> {
  const res = await fetch(`${app.baseUrl}/admin/projects`, { headers: { Cookie: cookie } });
  expect(res.status).toBe(200);
  return parseAdminRows(await res.text());
}

async function workSlugs(): Promise<string[]> {
  const res = await fetch(`${app.baseUrl}/work`);
  expect(res.status).toBe(200);
  const html = await res.text();
  return [...html.matchAll(/href="\/work\/([a-z0-9-]+)"/g)].map((m) => m[1]);
}

async function reorder(ids: unknown, withAuth = true): Promise<{ status: number; body: { ok?: boolean; error?: string } }> {
  const res = await fetch(`${app.baseUrl}/api/admin/projects/reorder`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(withAuth ? { Cookie: cookie } : {}),
      Origin: app.baseUrl,
    },
    body: JSON.stringify({ ids }),
  });
  return { status: res.status, body: (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string } };
}

describe("project reorder validation", () => {
  it("requires authentication", async () => {
    const res = await reorder([1], false);
    expect(res.status).toBe(401);
  });

  it("rejects an empty id list without changing the order", async () => {
    const before = await adminRows();
    const res = await reorder([]);
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
    expect(await adminRows()).toEqual(before);
    expect(await workSlugs()).toEqual(before.map((r) => r.slug));
  });

  it("rejects duplicate ids", async () => {
    const before = await adminRows();
    const res = await reorder([before[0].id, before[0].id]);
    expect(res.status).toBe(400);
    expect(await adminRows()).toEqual(before);
  });

  it("rejects an unknown id and leaves every project in place", async () => {
    const before = await adminRows();
    const res = await reorder([999_999]);
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
    expect(await adminRows()).toEqual(before);
    expect(await workSlugs()).toEqual(before.map((r) => r.slug));
  });

  it("rejects a mixed list containing an unknown id without partially applying it", async () => {
    const before = await adminRows();
    const ids = before.map((r) => r.id).reverse();
    const res = await reorder([...ids.slice(0, -1), 999_999]);
    expect(res.status).toBe(400);
    expect(await adminRows()).toEqual(before);
    expect(await workSlugs()).toEqual(before.map((r) => r.slug));
  });

  it("saves a valid complete order and reflects it on the admin list and the public work page", async () => {
    const extraId = await createProject("reorder-fixture");
    const before = await adminRows();
    expect(before.some((r) => r.id === extraId)).toBe(true);

    const reversed = [...before].reverse();
    const res = await reorder(reversed.map((r) => r.id));
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);

    expect(await adminRows()).toEqual(reversed);
    expect(await workSlugs()).toEqual(reversed.map((r) => r.slug));
  });
});
