import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { login, startApp, type RunningApp } from "../helpers/app";

const CREDENTIALS = { username: "a11y-tester", password: "names-passphrase" };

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

function stripScripts(page: string): string {
  return page
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<template\b[\s\S]*?<\/template>/gi, "");
}

function decode(text: string): string {
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&[a-z#0-9]+;/gi, "x")
    .replace(/\s+/g, " ")
    .trim();
}

type Finding = { kind: string; snippet: string };

function inspect(page: string): { unnamed: Finding[]; imagesWithoutAlt: Finding[]; total: number } {
  const body = stripScripts(page);
  const unnamed: Finding[] = [];

  for (const tag of ["a", "button"] as const) {
    const re = new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)<\\/${tag}>`, "gi");
    for (const match of body.matchAll(re)) {
      const attrs = match[1];
      const inner = match[2];
      if (/aria-hidden="true"/.test(attrs)) continue;
      const hasLabel = /aria-label="[^"]+\S[^"]*"/.test(attrs) || /aria-labelledby="[^"]+\S[^"]*"/.test(attrs) || /title="[^"]+\S[^"]*"/.test(attrs);
      const text = decode(inner);
      const hasImageAlt = /<img\b[^>]*\balt="[^"]*\S[^"]*"/i.test(inner);
      if (!hasLabel && text === "" && !hasImageAlt) {
        unnamed.push({ kind: tag, snippet: `<${tag}${attrs.slice(0, 160)}>` });
      }
    }
  }

  const imagesWithoutAlt: Finding[] = [];
  for (const match of body.matchAll(/<img\b([^>]*)>/gi)) {
    if (!/\balt=/.test(match[1])) {
      imagesWithoutAlt.push({ kind: "img", snippet: match[0].slice(0, 160) });
    }
  }

  return { unnamed, imagesWithoutAlt, total: body.length };
}

describe("accessible names", () => {
  it("every link, button and image has an accessible name or alt text", async () => {
    const work = await html("/work");
    const slug = work.match(/href="\/work\/([a-z0-9-]+)"/)?.[1] ?? "";
    expect(slug).toBeTruthy();
    const adminProjects = await html("/admin/projects", true);
    const projectId = adminProjects.match(/\/admin\/projects\/(\d+)"/)?.[1] ?? "";
    expect(projectId).toBeTruthy();

    const pages: Array<[string, boolean]> = [
      ["/", false],
      ["/work", false],
      [`/work/${slug}`, false],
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
      const { unnamed, imagesWithoutAlt } = inspect(page);
      for (const f of unnamed) problems.push(`${pathname} <${f.kind}> without name: ${f.snippet}`);
      for (const f of imagesWithoutAlt) problems.push(`${pathname} <img> without alt: ${f.snippet}`);
    }
    expect(problems, problems.slice(0, 20).join("\n")).toEqual([]);
  });
});
