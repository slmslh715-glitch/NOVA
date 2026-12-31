import path from "node:path";
import { pathToFileURL } from "node:url";
import { createClient, type Client } from "@libsql/client";
import { afterEach, describe, expect, it } from "vitest";
import { login, startApp, type RunningApp } from "../helpers/app";

const CREDENTIALS = { username: "tester", password: "view-tracking-passphrase" };
const running: RunningApp[] = [];
const clients: Client[] = [];

async function start(): Promise<{ app: RunningApp; db: Client }> {
  const app = await startApp({ admin: CREDENTIALS });
  running.push(app);
  // First page view initialises and seeds the database.
  const warm = await fetch(`${app.baseUrl}/`);
  expect(warm.status).toBe(200);
  await warm.arrayBuffer();
  const db = createClient({ url: pathToFileURL(path.join(app.dataDir, "nova.db")).href });
  clients.push(db);
  await db.execute("PRAGMA busy_timeout = 5000");
  return { app, db };
}

afterEach(async () => {
  for (const db of clients.splice(0)) db.close();
  while (running.length) await running.pop()!.stop();
});

const today = () => new Date().toISOString().slice(0, 10);

async function counters(db: Client, slug: string): Promise<{ views: number | null; daily: number }> {
  const project = await db.execute({ sql: "SELECT views FROM projects WHERE slug = ?", args: [slug] });
  const day = await db.execute({ sql: "SELECT count FROM daily_views WHERE day = ?", args: [today()] });
  return {
    views: project.rows[0] ? Number(project.rows[0].views) : null,
    daily: Number(day.rows[0]?.count ?? 0),
  };
}

function track(baseUrl: string, slug: string): Promise<Response> {
  return fetch(`${baseUrl}/api/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slug }),
  });
}

async function createProject(app: RunningApp, cookie: string, slug: string, published: boolean): Promise<void> {
  const res = await fetch(`${app.baseUrl}/api/admin/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie, Origin: app.baseUrl },
    body: JSON.stringify({
      title: `Project ${slug}`,
      slug,
      category: "Web Design",
      excerpt: "Tracking fixture.",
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

describe("view tracking", () => {
  it("increments the project views and the daily counter for a published project", async () => {
    const { app, db } = await start();
    const before = await counters(db, "pulse-health-app");
    expect(before.views).not.toBeNull();

    const res = await track(app.baseUrl, "pulse-health-app");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const after = await counters(db, "pulse-health-app");
    expect(after.views).toBe(before.views! + 1);
    expect(after.daily).toBe(before.daily + 1);
  });

  it("does not touch any counter for a slug that does not exist", async () => {
    const { app, db } = await start();
    const before = await counters(db, "does-not-exist");

    const res = await track(app.baseUrl, "does-not-exist");

    expect(res.status).toBe(200);
    const after = await counters(db, "does-not-exist");
    expect(after.views).toBeNull();
    expect(after.daily).toBe(before.daily);
  });

  it("does not touch any counter for a draft project", async () => {
    const { app, db } = await start();
    const auth = await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password);
    expect(auth.status).toBe(200);
    await createProject(app, auth.cookie, "draft-project", false);
    const before = await counters(db, "draft-project");
    expect(before.views).toBe(0);

    const res = await track(app.baseUrl, "draft-project");

    expect(res.status).toBe(200);
    const after = await counters(db, "draft-project");
    expect(after.views).toBe(0);
    expect(after.daily).toBe(before.daily);
  });

  it("stops counting a project once it is unpublished", async () => {
    const { app, db } = await start();
    const auth = await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password);
    expect(auth.status).toBe(200);
    const row = await db.execute({ sql: "SELECT id FROM projects WHERE slug = ?", args: ["pulse-health-app"] });
    const id = Number(row.rows[0].id);
    const status = await fetch(`${app.baseUrl}/api/admin/projects/${id}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: auth.cookie, Origin: app.baseUrl },
      body: JSON.stringify({ published: false }),
    });
    expect(status.status).toBe(200);
    const before = await counters(db, "pulse-health-app");

    const res = await track(app.baseUrl, "pulse-health-app");

    expect(res.status).toBe(200);
    const after = await counters(db, "pulse-health-app");
    expect(after.views).toBe(before.views);
    expect(after.daily).toBe(before.daily);
  });
});
