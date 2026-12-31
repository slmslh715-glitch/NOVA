import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startApp, type RunningApp } from "../helpers/app";

let app: RunningApp;
let slug = "";

beforeAll(async () => {
  app = await startApp();
  const work = await (await fetch(`${app.baseUrl}/work`)).text();
  slug = work.match(/href="\/work\/([a-z0-9-]+)"/)?.[1] ?? "";
  expect(slug).toBeTruthy();
});

afterAll(async () => {
  await app.stop();
});

type Heading = { level: number; text: string };

function headings(html: string): Heading[] {
  return [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map((m) => ({
    level: Number(m[1]),
    text: m[2]
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  }));
}

function skips(hs: Heading[]): string[] {
  const out: string[] = [];
  for (let i = 1; i < hs.length; i++) {
    if (hs[i].level > hs[i - 1].level + 1) {
      out.push(`h${hs[i - 1].level} "${hs[i - 1].text}" -> h${hs[i].level} "${hs[i].text}"`);
    }
  }
  return out;
}

async function pageHeadings(pathname: string): Promise<Heading[]> {
  const res = await fetch(`${app.baseUrl}${pathname}`);
  expect(res.status).toBe(200);
  return headings(await res.text());
}

describe("heading hierarchy", () => {
  it("has one h1 and no skipped levels on the home page", async () => {
    const hs = await pageHeadings("/");
    expect(hs.filter((h) => h.level === 1)).toHaveLength(1);
    expect(skips(hs)).toEqual([]);
  });

  it("has one h1 and no skipped levels on /work", async () => {
    const hs = await pageHeadings("/work");
    expect(hs.filter((h) => h.level === 1)).toHaveLength(1);
    expect(skips(hs), JSON.stringify(hs)).toEqual([]);
  });

  it("has one h1 and no skipped levels on a project page", async () => {
    const hs = await pageHeadings(`/work/${slug}`);
    expect(hs.filter((h) => h.level === 1)).toHaveLength(1);
    expect(skips(hs), JSON.stringify(hs)).toEqual([]);
  });
});
