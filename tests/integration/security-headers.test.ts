import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startApp, type RunningApp } from "../helpers/app";

let app: RunningApp;

beforeAll(async () => {
  app = await startApp();
});

afterAll(async () => {
  await app.stop();
});

describe("security headers", () => {
  it("sends a Content-Security-Policy-Report-Only header on public and admin pages", async () => {
    for (const pathname of ["/", "/work", "/admin/login"]) {
      const res = await fetch(`${app.baseUrl}${pathname}`);
      expect(res.status).toBeLessThan(400);
      const csp = res.headers.get("content-security-policy-report-only");
      expect(csp, `missing Report-Only CSP on ${pathname}`).toBeTruthy();
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("frame-ancestors 'self'");
      expect(csp).toContain("base-uri 'self'");
      await res.arrayBuffer().catch(() => undefined);
    }
  });

  it("never sends an enforcing Content-Security-Policy header", async () => {
    for (const pathname of ["/", "/work", "/admin/login"]) {
      const res = await fetch(`${app.baseUrl}${pathname}`);
      expect(res.headers.get("content-security-policy")).toBeNull();
      await res.arrayBuffer().catch(() => undefined);
    }
  });

  it("keeps the existing baseline security headers", async () => {
    const res = await fetch(`${app.baseUrl}/`);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("SAMEORIGIN");
    expect(res.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(res.headers.get("permissions-policy")).toBe("camera=(), microphone=(), geolocation=()");
    expect(res.headers.get("x-powered-by")).toBeNull();
    await res.arrayBuffer().catch(() => undefined);
  });
});
