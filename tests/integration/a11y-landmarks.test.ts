import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { login, startApp, type RunningApp } from "../helpers/app";

const CREDENTIALS = { username: "a11y-tester", password: "landmark-passphrase" };

let app: RunningApp;
let cookie = "";
let slug = "";

beforeAll(async () => {
  app = await startApp({ admin: CREDENTIALS });
  cookie = (await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password)).cookie;
  const work = await (await fetch(`${app.baseUrl}/work`)).text();
  slug = work.match(/href="\/work\/([a-z0-9-]+)"/)?.[1] ?? "";
  expect(slug).toBeTruthy();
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

function expectSkipLinkAndMain(page: string, mainId: string, label: string) {
  expect(page, `${label}: skip link missing`).toMatch(
    new RegExp(`<a[^>]*href="#${mainId}"[^>]*class="skip-link"[^>]*>Skip to main content</a>`),
  );
  expect(page, `${label}: main landmark missing`).toMatch(new RegExp(`<main[^>]*id="${mainId}"`));
  expect(page.match(/<main\b/g)?.length, `${label}: expected exactly one main landmark`).toBe(1);
}

describe("skip link and landmarks", () => {
  it("offers a skip link and a #main target on the home page", async () => {
    const page = await html("/");
    expectSkipLinkAndMain(page, "main", "/");
    expect(page).toMatch(/id="top"/);
    expect(page).toMatch(/href="#top"/);
  });

  it("offers a skip link, #main target and a #top anchor on /work", async () => {
    const page = await html("/work");
    expectSkipLinkAndMain(page, "main", "/work");
    expect(page, "/work: #top target missing").toMatch(/id="top"/);
    expect(page).toMatch(/href="#top"/);
  });

  it("offers a skip link, #main target and a #top anchor on a project page", async () => {
    const page = await html(`/work/${slug}`);
    expectSkipLinkAndMain(page, "main", `/work/${slug}`);
    expect(page, `/work/${slug}: #top target missing`).toMatch(/id="top"/);
    expect(page).toMatch(/href="#top"/);
  });

  it("offers a skip link and a #admin-main target inside the admin shell", async () => {
    const page = await html("/admin", true);
    expectSkipLinkAndMain(page, "admin-main", "/admin");
  });
});
