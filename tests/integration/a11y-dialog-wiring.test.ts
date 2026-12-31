import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { login, startApp, type RunningApp } from "../helpers/app";

const CREDENTIALS = { username: "a11y-tester", password: "dialog-passphrase" };

let app: RunningApp;
let cookie = "";

beforeAll(async () => {
  app = await startApp({ admin: CREDENTIALS });
  cookie = (await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password)).cookie;
});

afterAll(async () => {
  await app.stop();
});

async function html(pathname: string, withAuth = false): Promise<string> {
  const res = await fetch(`${app.baseUrl}${pathname}`, {
    headers: withAuth ? { Cookie: cookie } : {},
  });
  expect(res.status).toBe(200);
  return res.text();
}

function buttonTag(page: string, label: string): string {
  const match = page.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`));
  expect(match, `button "${label}" not found`).toBeTruthy();
  return match![0];
}

describe("dialog trigger wiring", () => {
  it("links the mobile menu trigger to its dialog", async () => {
    const page = await html("/");
    const trigger = buttonTag(page, "Open menu");
    expect(trigger).toContain('aria-controls="mobile-menu"');
    expect(trigger).toContain('aria-expanded="false"');
  });

  it("links the admin menu trigger to its drawer", async () => {
    const page = await html("/admin", true);
    const trigger = buttonTag(page, "Open admin menu");
    expect(trigger).toContain('aria-controls="admin-menu"');
    expect(trigger).toContain('aria-expanded="false"');
  });
});
