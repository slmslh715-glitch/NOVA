import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { removeDir, startApp, type RunningApp } from "../helpers/app";

let dataDir: string;
let appA: RunningApp;
let appB: RunningApp;

beforeAll(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "nova-rate-shared-"));
  appA = await startApp({ dataDir });
  appB = await startApp({ dataDir });
  // Warm both instances sequentially so schema init never races on a fresh file.
  await (await fetch(`${appA.baseUrl}/`)).text();
  await (await fetch(`${appB.baseUrl}/`)).text();
});

afterAll(async () => {
  await Promise.all([appA.stop(), appB.stop()]);
  await removeDir(dataDir);
});

function sendContact(baseUrl: string, ip: string): Promise<Response> {
  return fetch(`${baseUrl}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify({
      name: "Rate Tester",
      email: "rate@example.com",
      message: "Hello there, this is a rate limit probe message.",
    }),
  });
}

describe("rate limit storage is shared across app instances", () => {
  it("enforces the contact limit across two separate servers on the same database", async () => {
    const ip = "203.0.113.10";

    // 3 requests against A + 3 against B must share the same 6-per-10min budget.
    for (let i = 0; i < 3; i++) {
      const resA = await sendContact(appA.baseUrl, ip);
      expect(resA.status).toBe(201);
      const resB = await sendContact(appB.baseUrl, ip);
      expect(resB.status).toBe(201);
    }

    const blockedOnA = await sendContact(appA.baseUrl, ip);
    expect(blockedOnA.status).toBe(429);
    expect(Number(blockedOnA.headers.get("retry-after"))).toBeGreaterThan(0);

    const blockedOnB = await sendContact(appB.baseUrl, ip);
    expect(blockedOnB.status).toBe(429);

    // A different client IP still has its own budget on either server.
    const otherIp = await sendContact(appB.baseUrl, "203.0.113.11");
    expect(otherIp.status).toBe(201);
  });
});
