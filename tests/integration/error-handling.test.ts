import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { startApp, type RunningApp } from "../helpers/app";

const CREDENTIALS = { username: "tester", password: "error-handling-passphrase" };
const GENERIC_ERROR = "Something went wrong on our side. Please try again.";

let app: RunningApp | null = null;
let tempRoot: string | null = null;

/** Starts the app with DATA_DIR under a regular file, so every database call throws. */
async function startBroken(): Promise<RunningApp> {
  // Windows tmpdir returns backslash paths, which the Next server process needs.
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "nova-broken-db-"));
  fs.writeFileSync(path.join(tempRoot, "blocker"), "not a directory");
  app = await startApp({ admin: CREDENTIALS, dataDir: path.join(tempRoot, "blocker", "data") });
  return app;
}

afterEach(async () => {
  if (app) await app.stop();
  app = null;
  if (tempRoot) {
    for (let attempt = 0; attempt < 15; attempt++) {
      try {
        fs.rmSync(tempRoot, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
        break;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 150));
      }
    }
  }
  tempRoot = null;
});

describe("API error responses", () => {
  it("returns a generic JSON 500 for unexpected failures across API routes", async () => {
    const running = await startBroken();
    const authHeaders = {
      "Content-Type": "application/json",
      Cookie: "nova_session=stale-session-token",
      Origin: running.baseUrl,
    };
    const publicHeaders = { "Content-Type": "application/json", Origin: running.baseUrl };

    const cases: Array<{ name: string; path: string; method: string; headers: Record<string, string>; body?: string }> = [
      {
        name: "contact",
        path: "/api/contact",
        method: "POST",
        headers: publicHeaders,
        body: JSON.stringify({
          name: "Test User",
          email: "test@example.com",
          message: "This is a test message body.",
        }),
      },
      { name: "track", path: "/api/track", method: "POST", headers: publicHeaders, body: JSON.stringify({ slug: "pulse-health-app" }) },
      {
        name: "login",
        path: "/api/auth/login",
        method: "POST",
        headers: publicHeaders,
        body: JSON.stringify({ username: "someone", password: "some-password" }),
      },
      { name: "logout", path: "/api/auth/logout", method: "POST", headers: authHeaders },
      { name: "list projects", path: "/api/admin/projects", method: "GET", headers: authHeaders },
      { name: "create project", path: "/api/admin/projects", method: "POST", headers: authHeaders, body: "{}" },
      { name: "update project", path: "/api/admin/projects/1", method: "PATCH", headers: authHeaders, body: "{}" },
      { name: "delete project", path: "/api/admin/projects/1", method: "DELETE", headers: authHeaders },
      {
        name: "project status",
        path: "/api/admin/projects/1/status",
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ published: false }),
      },
      { name: "reorder projects", path: "/api/admin/projects/reorder", method: "POST", headers: authHeaders, body: JSON.stringify({ ids: [1] }) },
      { name: "read message", path: "/api/admin/messages/1", method: "PATCH", headers: authHeaders, body: JSON.stringify({ read: true }) },
      { name: "delete message", path: "/api/admin/messages/1", method: "DELETE", headers: authHeaders },
      { name: "settings", path: "/api/admin/settings", method: "PATCH", headers: authHeaders, body: "{}" },
      {
        name: "password",
        path: "/api/admin/password",
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ current: "old-password", next: "new-password-123" }),
      },
      { name: "upload mode", path: "/api/admin/upload", method: "GET", headers: authHeaders },
      { name: "upload save", path: "/api/admin/upload", method: "POST", headers: authHeaders },
      { name: "upload token", path: "/api/admin/upload/blob", method: "POST", headers: authHeaders, body: "{}" },
      { name: "upload verify", path: "/api/admin/upload/verify", method: "POST", headers: authHeaders, body: "{}" },
    ];

    for (const testCase of cases) {
      const res = await fetch(`${running.baseUrl}${testCase.path}`, {
        method: testCase.method,
        headers: testCase.headers,
        body: testCase.body,
      });
      const text = await res.text();
      expect(res.status, `${testCase.method} ${testCase.path} status`).toBe(500);
      expect(res.headers.get("content-type") ?? "", `${testCase.name} content-type`).toContain("application/json");
      expect(text, `${testCase.name} must not leak internals`).not.toMatch(/ENOTDIR|mkdir|nova\.db|blocker|SQLITE|at \w+ \(/i);
      expect(JSON.parse(text), `${testCase.name} body`).toEqual({ error: GENERIC_ERROR });
    }
  });
});

describe("page error boundaries", () => {
  it("serves the custom error UI for an unexpected server error without leaking details", async () => {
    const running = await startBroken();
    const res = await fetch(`${running.baseUrl}/`);
    expect(res.status).toBe(500);
    expect(res.headers.get("content-type") ?? "").toContain("text/html");
    const html = await res.text();

    expect(html).not.toMatch(/ENOTDIR|nova\.db|blocker|SQLITE/i);

    // The 500 shell streams the error boundary modules as client chunks; they must carry our fallback UI.
    const chunks = [...new Set([...html.matchAll(/\/_next\/static\/chunks\/[A-Za-z0-9_-]+\.js/g)].map((m) => m[0]))];
    expect(chunks.length).toBeGreaterThan(0);
    const code = (
      await Promise.all(chunks.map((chunk) => fetch(`${running.baseUrl}${chunk}`).then((r) => r.text())))
    ).join("\n");
    expect(code).toContain("This page hit a snag.");
    expect(code).toContain("Something went wrong.");
    expect(code).toContain("Try again");
  });
});
