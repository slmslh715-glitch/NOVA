import { afterEach, describe, expect, it } from "vitest";
import { startApp, type RunningApp } from "../helpers/app";

const running: RunningApp[] = [];

async function start(): Promise<RunningApp> {
  const app = await startApp();
  running.push(app);
  return app;
}

afterEach(async () => {
  while (running.length) await running.pop()!.stop();
});

function headOf(html: string): string {
  const start = html.indexOf("<head");
  const end = html.indexOf("</head>");
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return html.slice(start, end);
}

function stylesheetHrefs(html: string): string[] {
  return [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map((m) => m[1]);
}

type CssRule = { selector: string; body: string };

function rulesFor(css: string, needle: string): CssRule[] {
  const rules: CssRule[] = [];
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = match[1].trim();
    if (selector.includes(needle) && !selector.startsWith("@")) rules.push({ selector, body: match[2] });
  }
  return rules;
}

describe("scroll reveal without JavaScript", () => {
  it("marks the document as JS-enabled from a synchronous inline script inside <head>", async () => {
    const app = await start();
    const res = await fetch(`${app.baseUrl}/`);
    expect(res.status).toBe(200);
    const html = await res.text();

    const head = headOf(html);
    const scripts = [...head.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    const marker = scripts.find((code) =>
      /document\.documentElement\.(setAttribute\(\s*["']data-js["']\s*,\s*["']on["']\s*\)|dataset\.js\s*=\s*["']on["'])/.test(code),
    );
    expect(marker, "an inline head script must flag JS support before the body is parsed").toBeTruthy();
    expect(html.indexOf("data-js")).toBeGreaterThan(-1);
    expect(html.indexOf("data-js")).toBeLessThan(html.indexOf("<body"));

    // The reveal wrapper is still rendered, so JS can animate it.
    expect(html).toContain('class="reveal');
  });

  it("only hides .reveal when the html element carries the JS flag, so no-JS visitors see every section", async () => {
    const app = await start();
    const res = await fetch(`${app.baseUrl}/work`);
    expect(res.status).toBe(200);
    const html = await res.text();

    const hrefs = stylesheetHrefs(html);
    expect(hrefs.length).toBeGreaterThan(0);
    const css = (
      await Promise.all(hrefs.map((href) => fetch(`${app.baseUrl}${href}`).then((r) => r.text())))
    ).join("\n");

    const revealRules = rulesFor(css, ".reveal");
    expect(revealRules.length).toBeGreaterThan(0);

    const hidingRules = revealRules.filter((rule) => /opacity\s*:\s*0\b/.test(rule.body));
    expect(hidingRules.length, "the template still hides .reveal before the observer fires").toBeGreaterThan(0);
    for (const rule of hidingRules) {
      expect(rule.selector, `hiding rule "${rule.selector}" must be scoped to the JS flag`).toMatch(
        /html\[data-js=["']?on["']?\]\s+\.reveal/,
      );
    }

    const visibleRules = revealRules.filter((rule) => /\.reveal\.is-visible/.test(rule.selector));
    expect(visibleRules.length).toBeGreaterThan(0);
    for (const rule of visibleRules) {
      expect(rule.selector, `visible rule "${rule.selector}" must be scoped to the JS flag`).toMatch(
        /html\[data-js=["']?on["']?\]\s+\.reveal\.is-visible/,
      );
    }
  });
});
