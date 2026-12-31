import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@libsql/client";
import { afterEach, describe, expect, it } from "vitest";
import { login, removeDir, startApp, waitFor, type RunningApp } from "../helpers/app";

const running: RunningApp[] = [];
const tempDirs = new Set<string>();

async function start(options: Parameters<typeof startApp>[0]): Promise<RunningApp> {
  const app = await startApp(options);
  running.push(app);
  return app;
}

function freshDataDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nova-seed-test-"));
  tempDirs.add(dir);
  return dir;
}

async function countUsers(dataDir: string): Promise<number> {
  const client = createClient({ url: pathToFileURL(path.join(dataDir, "nova.db")).href });
  try {
    const result = await client.execute("SELECT COUNT(*) AS c FROM users");
    return Number(result.rows[0]?.c ?? 0);
  } finally {
    client.close();
  }
}

afterEach(async () => {
  while (running.length) await running.pop()!.stop();
  for (const dir of tempDirs) await removeDir(dir);
  tempDirs.clear();
});

describe("first admin account seeding", () => {
  it("refuses to create an admin when ADMIN_USERNAME and ADMIN_PASSWORD are both missing", async () => {
    const dataDir = freshDataDir();
    const app = await start({ dataDir, admin: null });

    const home = await fetch(`${app.baseUrl}/`);
    expect(home.status).toBe(500);

    const explained = await waitFor(
      () => app.logs().includes("ADMIN_USERNAME") && app.logs().includes("ADMIN_PASSWORD"),
      8000,
    );
    expect(explained).toBe(true);
    expect(await countUsers(dataDir)).toBe(0);

    const attempt = await login(app.baseUrl, "admin", "nova-admin-2026");
    expect(attempt.status).not.toBe(200);
    expect(attempt.cookie).toBe("");
  });

  it("refuses to create an admin when only one of the two variables is set", async () => {
    const dataDir = freshDataDir();
    const app = await start({ dataDir, admin: null, env: { ADMIN_USERNAME: "tester" } });

    const home = await fetch(`${app.baseUrl}/`);
    expect(home.status).toBe(500);
    expect(await countUsers(dataDir)).toBe(0);
  });

  it("creates the admin from ADMIN_USERNAME / ADMIN_PASSWORD and allows signing in", async () => {
    const dataDir = freshDataDir();
    const credentials = { username: "tester", password: "first-admin-passphrase" };
    const app = await start({ dataDir, admin: credentials });

    const home = await fetch(`${app.baseUrl}/`);
    expect(home.status).toBe(200);
    expect(await countUsers(dataDir)).toBe(1);

    const result = await login(app.baseUrl, credentials.username, credentials.password);
    expect(result.status).toBe(200);
    expect(result.cookie).toMatch(/^nova_session=/);

    const admin = await fetch(`${app.baseUrl}/api/admin/upload`, { headers: { Cookie: result.cookie } });
    expect(admin.status).not.toBe(401);
  });

  it("keeps an existing admin account working after the env variables are removed", async () => {
    const dataDir = freshDataDir();
    const credentials = { username: "tester", password: "kept-admin-passphrase" };

    const first = await start({ dataDir, admin: credentials });
    expect((await login(first.baseUrl, credentials.username, credentials.password)).status).toBe(200);
    await first.stop();
    running.splice(running.indexOf(first), 1);

    const second = await start({ dataDir, admin: null });
    const home = await fetch(`${second.baseUrl}/`);
    expect(home.status).toBe(200);
    expect(await countUsers(dataDir)).toBe(1);
    expect((await login(second.baseUrl, credentials.username, credentials.password)).status).toBe(200);
  });
});
