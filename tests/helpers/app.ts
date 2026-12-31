import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(HERE, "../..");
const NEXT_BIN = path.join(PROJECT_ROOT, "node_modules", "next", "dist", "bin", "next");

// Keys that must never leak from the shell or .env files into a test server.
// They are set to "" (not deleted) because Next's env loader only fills keys that are undefined,
// so an explicit "" also blocks any value in .env.local.
const PINNED_ENV_KEYS = [
  "TURSO_DATABASE_URL",
  "TURSO_AUTH_TOKEN",
  "BLOB_READ_WRITE_TOKEN",
  "BLOB_STORE_ID",
  "VERCEL_OIDC_TOKEN",
  "BLOB_WEBHOOK_PUBLIC_KEY",
  "ADMIN_USERNAME",
  "ADMIN_PASSWORD",
  "DATA_DIR",
  "VERCEL",
  "VERCEL_ENV",
  "VERCEL_URL",
  "VERCEL_BRANCH_URL",
  "VERCEL_PROJECT_PRODUCTION_URL",
  "VERCEL_BLOB_CALLBACK_URL",
  "NEXT_PUBLIC_SITE_URL",
];

export function cleanEnv(extra: Record<string, string | undefined> = {}): NodeJS.ProcessEnv {
  const env: Record<string, string | undefined> = { ...process.env };
  delete env.NODE_ENV;
  delete env.NEXT_TELEMETRY_DISABLED;
  for (const key of PINNED_ENV_KEYS) env[key] = "";
  env.NEXT_TELEMETRY_DISABLED = "1";
  for (const [key, value] of Object.entries(extra)) {
    if (value === undefined) delete env[key];
    else env[key] = value;
  }
  return env as NodeJS.ProcessEnv;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Windows can keep a just-killed child's file handles open for a moment. */
export async function removeDir(dir: string): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
      return;
    } catch {
      await sleep(150);
    }
  }
}

export async function waitFor(check: () => boolean | Promise<boolean>, timeoutMs = 10000, intervalMs = 100): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await check()) return true;
    await sleep(intervalMs);
  }
  return false;
}

/** Runs `next build` against the working tree with isolated data and no service credentials. */
export async function buildTestApp(): Promise<void> {
  if (process.env.NOVA_TEST_REUSE_BUILD === "1" && fs.existsSync(path.join(PROJECT_ROOT, ".next", "BUILD_ID"))) {
    return;
  }
  const buildDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "nova-build-data-"));
  try {
    await new Promise<void>((resolve, reject) => {
      const child = spawn(process.execPath, [NEXT_BIN, "build"], {
        cwd: PROJECT_ROOT,
        // Build-only fake Blob token so next.config.ts bakes a known store host for the
        // image optimizer tests. Runtime test servers still get every BLOB_* value blanked.
        env: cleanEnv({ DATA_DIR: buildDataDir, BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_teststore123_fakekey" }),
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      });
      let output = "";
      child.stdout?.on("data", (chunk) => (output += String(chunk)));
      child.stderr?.on("data", (chunk) => (output += String(chunk)));
      child.on("error", reject);
      child.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`next build failed (exit ${code})\n${output.slice(-4000)}`));
      });
    });
  } finally {
    fs.rmSync(buildDataDir, { recursive: true, force: true });
  }
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

export type AdminCredentials = { username: string; password: string };

export type StartOptions = {
  env?: Record<string, string | undefined>;
  /** Use an existing (or chosen) data directory; it is left in place after stop(). */
  dataDir?: string;
  /** Pass null to start without ADMIN_USERNAME / ADMIN_PASSWORD. */
  admin?: AdminCredentials | null;
};

export type RunningApp = {
  baseUrl: string;
  dataDir: string;
  stop: () => Promise<void>;
  logs: () => string;
};

function killTree(child: ChildProcess): void {
  if (process.platform === "win32" && child.pid) {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
  } else {
    child.kill("SIGTERM");
  }
}

export async function startApp(options: StartOptions = {}): Promise<RunningApp> {
  if (!fs.existsSync(path.join(PROJECT_ROOT, ".next", "BUILD_ID"))) {
    throw new Error("Test build is missing; run through vitest so globalSetup builds it.");
  }
  const ownsDataDir = !options.dataDir;
  const dataDir = options.dataDir ?? fs.mkdtempSync(path.join(os.tmpdir(), "nova-fix-data-"));
  const credentials: AdminCredentials =
    options.admin ?? { username: "tester", password: randomBytes(12).toString("hex") };
  const env = cleanEnv({
    DATA_DIR: dataDir,
    ...(options.admin === null
      ? {}
      : { ADMIN_USERNAME: credentials.username, ADMIN_PASSWORD: credentials.password }),
    ...options.env,
  });
  const port = await freePort();
  const child = spawn(process.execPath, [NEXT_BIN, "start", "-p", String(port), "-H", "127.0.0.1"], {
    cwd: PROJECT_ROOT,
    env,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  let logs = "";
  child.stdout?.on("data", (chunk) => (logs += String(chunk)));
  child.stderr?.on("data", (chunk) => (logs += String(chunk)));
  let exited = false;
  let exitCode: number | null = null;
  const exitPromise = new Promise<void>((resolve) => {
    child.on("close", (code) => {
      exited = true;
      exitCode = code;
      resolve();
    });
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  let up = false;
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline && !exited) {
    try {
      const res = await fetch(`${baseUrl}/favicon.ico`, { signal: AbortSignal.timeout(1500) });
      await res.arrayBuffer().catch(() => undefined);
      up = true;
      break;
    } catch {
      await sleep(150);
    }
  }
  if (!up) {
    killTree(child);
    throw new Error(`next start did not become ready (exit ${exitCode})\n${logs.slice(-3000)}`);
  }

  let stopped = false;
  const stop = async () => {
    if (stopped) return;
    stopped = true;
    if (!exited) {
      killTree(child);
      await Promise.race([exitPromise, sleep(5000)]);
    }
    if (ownsDataDir) await removeDir(dataDir);
  };

  return { baseUrl, dataDir, stop, logs: () => logs };
}

export async function login(
  baseUrl: string,
  username: string,
  password: string,
): Promise<{ cookie: string; status: number; body: unknown }> {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: baseUrl },
    body: JSON.stringify({ username, password }),
  });
  const body = await res.json().catch(() => null);
  const setCookies = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
  const session = setCookies.find((c) => c.startsWith("nova_session=")) ?? "";
  return { cookie: session.split(";")[0], status: res.status, body };
}

/** 1x1 transparent PNG. */
export const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

export const FAKE_PNG = Buffer.from("this is not an image at all, just text pretending to be a png");

export function pngFile(name: string, bytes: Buffer = TINY_PNG, type = "image/png"): File {
  return new File([new Uint8Array(bytes)], name, { type });
}
