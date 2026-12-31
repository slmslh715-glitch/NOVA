import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { login, startApp, type RunningApp } from "../helpers/app";

const CREDENTIALS = { username: "a11y-tester", password: "targets-passphrase" };

let app: RunningApp;
let cookie = "";

beforeAll(async () => {
  app = await startApp({ admin: CREDENTIALS });
  cookie = (await login(app.baseUrl, CREDENTIALS.username, CREDENTIALS.password)).cookie;
});

afterAll(async () => {
  await app.stop();
});

type El = { tag: string; attrs: string; inner: string };

function stripScripts(page: string): string {
  return page
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<template\b[\s\S]*?<\/template>/gi, "");
}

function slice(html: string, open: string, close: string): string {
  const start = html.indexOf(open);
  const end = html.indexOf(close, start + open.length);
  return start >= 0 && end > start ? html.slice(start, end + close.length) : "";
}

function elements(html: string, tag: "a" | "button"): El[] {
  const body = stripScripts(html);
  const re = new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)<\\/${tag}>`, "gi");
  return [...body.matchAll(re)].map((m) => ({ tag, attrs: m[1], inner: m[2] }));
}

function attr(attrs: string, name: string): string {
  const m = attrs.match(new RegExp(`\\b${name}="([^"]*)"`));
  return m ? m[1] : "";
}

function textOf(el: El): string {
  return el.inner
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

// Any of these guarantees a tap target of at least 40px in height.
function tall(el: El): boolean {
  const cls = attr(el.attrs, "class");
  return (
    /\bmin-h-\[4\dpx\]/.test(cls) ||
    (/\bh-10\b/.test(cls) && /\bw-10\b/.test(cls)) ||
    /\bh-11\b/.test(cls) ||
    /\bh-14\b/.test(cls) ||
    /\bpy-(?:3\.5|4|5|6)\b/.test(cls)
  );
}

function tallSquare(el: El): boolean {
  const cls = attr(el.attrs, "class");
  return /\bh-10\b/.test(cls) && /\bw-10\b/.test(cls);
}

async function html(pathname: string, withAuth = false): Promise<string> {
  const res = await fetch(`${app.baseUrl}${pathname}`, {
    headers: withAuth ? { Cookie: cookie } : {},
  });
  expect(res.status).toBe(200);
  return res.text();
}

describe("touch targets are at least 40px", () => {
  it("every link and button inside the public header and footer is at least 40px tall", async () => {
    const problems: string[] = [];
    for (const pathname of ["/", "/work"]) {
      const page = await html(pathname);
      for (const [name, chunk] of [
        ["header", slice(page, "<header", "</header>")],
        ["footer", slice(page, "<footer", "</footer>")],
      ] as const) {
        expect(chunk, `${pathname} has no ${name}`).not.toBe("");
        for (const tag of ["a", "button"] as const) {
          for (const el of elements(chunk, tag)) {
            if (!tall(el)) {
              problems.push(`${pathname} ${name}: <${el.tag}> ${textOf(el).slice(0, 40)} :: ${attr(el.attrs, "class").slice(0, 90)}`);
            }
          }
        }
      }
      const navLinks = elements(slice(page, "<header", "</header>"), "a").filter((el) =>
        ["Work", "Services", "About", "Contact"].includes(textOf(el)),
      );
      expect(navLinks.length, `${pathname} header nav links`).toBeGreaterThanOrEqual(4);
      for (const el of navLinks) {
        if (!/\bmin-w-\[40px\]/.test(attr(el.attrs, "class"))) {
          problems.push(`${pathname} header nav: ${textOf(el)} :: ${attr(el.attrs, "class").slice(0, 90)}`);
        }
      }
    }
    expect(problems, problems.join("\n")).toEqual([]);
  });

  it("home social links, About 'Say hello' and the project breadcrumb + CTA are at least 40px tall", async () => {
    const home = await html("/");
    const problems: string[] = [];

    const socials = elements(home, "a").filter((el) => /^(GitHub|LinkedIn|Dribbble)\b/.test(textOf(el)));
    expect(socials.length).toBeGreaterThan(0);
    for (const el of socials) {
      if (!tall(el)) problems.push(`/ social: ${textOf(el)} :: ${attr(el.attrs, "class").slice(0, 90)}`);
    }

    for (const label of ["Say hello", "hello@"]) {
      const found = elements(home, "a").filter((el) => textOf(el).includes(label));
      expect(found.length, `home link '${label}'`).toBeGreaterThan(0);
      for (const el of found) {
        if (!tall(el)) problems.push(`/ ${label}: ${attr(el.attrs, "class").slice(0, 90)}`);
      }
    }

    const work = await html("/work");
    const slug = work.match(/href="(\/work\/[a-z0-9-]+)"/)?.[1] ?? "";
    expect(slug).toBeTruthy();
    const project = await html(slug);
    for (const label of ["Work", "Start a similar project"]) {
      const found = elements(project, "a").filter((el) => textOf(el) === label);
      expect(found.length, `project link '${label}'`).toBeGreaterThan(0);
      for (const el of found) {
        if (!tall(el)) problems.push(`${slug} ${label}: ${attr(el.attrs, "class").slice(0, 90)}`);
      }
    }

    expect(problems, problems.join("\n")).toEqual([]);
  });

  it("admin small controls (password toggles, table actions, filter pills, tabs, switches, uploader) are at least 40px", async () => {
    const problems: string[] = [];
    const check = (pathname: string, tag: "a" | "button", page: string, predicate: (el: El) => boolean, square: boolean, label: string) => {
      const picked = elements(page, tag).filter(predicate);
      expect(picked.length, `${pathname}: no ${label}`).toBeGreaterThan(0);
      for (const el of picked) {
        if (!(square ? tallSquare(el) : tall(el))) {
          problems.push(`${pathname} ${label}: <${el.tag}> ${attr(el.attrs, "aria-label") || textOf(el)} :: ${attr(el.attrs, "class").slice(0, 90)}`);
        }
      }
    };

    const login = await html("/admin/login");
    check("/admin/login", "button", login, (el) => /^Show password$/.test(attr(el.attrs, "aria-label")), true, "password toggle");

    const overview = await html("/admin", true);
    check("/admin", "a", overview, (el) => /admin — overview$/.test(attr(el.attrs, "aria-label")), false, "brand link");
    check("/admin", "a", overview, (el) => ["All messages", "Manage"].includes(textOf(el)), false, "section link");

    const projects = await html("/admin/projects", true);
    check("/admin/projects", "button", projects, (el) => /^Move .* (up|down)$/.test(attr(el.attrs, "aria-label")), true, "reorder button");
    check("/admin/projects", "button", projects, (el) => /^(Feature |Remove .* from featured$)/.test(attr(el.attrs, "aria-label")), true, "featured button");
    check("/admin/projects", "button", projects, (el) => /^Delete /.test(attr(el.attrs, "aria-label")), true, "delete button");
    check("/admin/projects", "button", projects, (el) => /^(Publish |Move .* to drafts$)/.test(attr(el.attrs, "aria-label")), false, "status toggle");
    check("/admin/projects", "a", projects, (el) => /^Edit /.test(attr(el.attrs, "aria-label")), true, "edit link");
    check("/admin/projects", "a", projects, (el) => /^View .* on the site$/.test(attr(el.attrs, "aria-label")), true, "view link");
    const projectId = projects.match(/\/admin\/projects\/(\d+)"/)?.[1] ?? "";
    expect(projectId).toBeTruthy();
    check("/admin/projects", "button", projects, (el) => /^All\s*\d+$/.test(textOf(el)), false, "filter pill");

    const edit = await html(`/admin/projects/${projectId}`, true);
    check(`/admin/projects/${projectId}`, "button", edit, (el) => ["Replace", "Remove"].includes(textOf(el)), false, "cover button");

    const fresh = await html("/admin/projects/new", true);
    check("/admin/projects/new", "button", fresh, (el) => attr(el.attrs, "role") === "tab", false, "tab");
    const switches = elements(fresh, "button").filter((el) => attr(el.attrs, "role") === "switch");
    expect(switches.length).toBeGreaterThan(0);
    for (const el of switches) {
      const cls = attr(el.attrs, "class");
      if (!(/\bh-10\b/.test(cls) && /\bw-\[60px\]/.test(cls))) problems.push(`/admin/projects/new switch: ${cls.slice(0, 90)}`);
    }

    const messages = await html("/admin/messages", true);
    check("/admin/messages", "button", messages, (el) => attr(el.attrs, "aria-pressed") !== "", false, "filter pill");

    const settings = await html("/admin/settings", true);
    check("/admin/settings", "button", settings, (el) => /^Show .*password$/.test(attr(el.attrs, "aria-label")), true, "password toggle");

    expect(problems, problems.join("\n")).toEqual([]);
  });
});
