import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { login, startApp, type RunningApp } from "../helpers/app";

const CREDENTIALS = { username: "a11y-tester", password: "contrast-passphrase" };

let app: RunningApp;
let cookie = "";

beforeAll(async () => {
  app = await startApp({ admin: CREDENTIALS });
  cookie = (await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password)).cookie;
});

afterAll(async () => {
  await app.stop();
});

async function html(pathname: string, withAuth = true): Promise<string> {
  const res = await fetch(`${app.baseUrl}${pathname}`, {
    headers: withAuth ? { Cookie: cookie } : {},
  });
  expect(res.status).toBe(200);
  return res.text();
}

// text-mute at 60-80% opacity drops below the WCAG AA 4.5:1 ratio for small text on --bg.
const LOW_CONTRAST_CLASS = /\btext-mute\/(?:50|60|70|75|80)\b/g;

describe("admin text contrast", () => {
  it("does not use low-opacity text-mute classes on admin pages", async () => {
    const projects = await html("/admin/projects");
    const projectId = projects.match(/\/admin\/projects\/(\d+)"/)?.[1] ?? "";
    expect(projectId).toBeTruthy();

    const pages: Array<[string, boolean]> = [
      ["/admin/login", false],
      ["/admin", true],
      ["/admin/projects", true],
      ["/admin/projects/new", true],
      [`/admin/projects/${projectId}`, true],
      ["/admin/messages", true],
      ["/admin/settings", true],
    ];

    const problems: string[] = [];
    for (const [pathname, withAuth] of pages) {
      const page = await html(pathname, withAuth);
      const matches = page.match(LOW_CONTRAST_CLASS);
      if (matches) problems.push(`${pathname}: ${[...new Set(matches)].join(", ")}`);
    }
    expect(problems, problems.join("\n")).toEqual([]);
  });
});
