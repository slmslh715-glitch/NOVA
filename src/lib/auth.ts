import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { get, run } from "./db";
import { hashPassword, verifyPassword } from "./password";

const COOKIE_NAME = "nova_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DUMMY_HASH = hashPassword("timing-equalizer-not-a-real-password");

export type AdminUser = { id: number; username: string };

export async function authenticate(username: string, password: string): Promise<AdminUser | null> {
  const row = await get("SELECT id, username, password_hash FROM users WHERE username = ?", [username]);
  if (!row) {
    verifyPassword(password, DUMMY_HASH);
    return null;
  }
  if (!verifyPassword(password, String(row.password_hash))) return null;
  return { id: Number(row.id), username: String(row.username) };
}

export async function createSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = Date.now() + SESSION_TTL_MS;
  await run("INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)", [
    token,
    userId,
    expiresAt,
    Date.now(),
  ]);
  await run("DELETE FROM sessions WHERE expires_at < ?", [Date.now()]);

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function getSessionUser(): Promise<AdminUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const row = await get(
    `SELECT u.id AS id, u.username AS username, s.expires_at AS expires_at
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`,
    [token],
  );
  if (!row) return null;
  if (Number(row.expires_at) < Date.now()) {
    await run("DELETE FROM sessions WHERE token = ?", [token]);
    return null;
  }
  return { id: Number(row.id), username: String(row.username) };
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) {
    await run("DELETE FROM sessions WHERE token = ?", [token]);
  }
  store.delete(COOKIE_NAME);
}

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    return Boolean(host) && new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function requireApiAdmin(
  request: Request,
): Promise<{ user: AdminUser; error?: never } | { user?: never; error: Response }> {
  if (!isSameOrigin(request)) {
    return { error: Response.json({ error: "Request origin not allowed." }, { status: 403 }) };
  }
  const user = await getSessionUser();
  if (!user) {
    return { error: Response.json({ error: "You need to sign in again." }, { status: 401 }) };
  }
  return { user };
}

export async function changePassword(userId: number, newPassword: string): Promise<void> {
  await run("UPDATE users SET password_hash = ? WHERE id = ?", [hashPassword(newPassword), userId]);
  await run(
    "INSERT INTO settings (key, value) VALUES ('admin_customized', '1') ON CONFLICT(key) DO UPDATE SET value = '1'",
  );
}

export async function verifyCurrentPassword(userId: number, password: string): Promise<boolean> {
  const row = await get("SELECT password_hash FROM users WHERE id = ?", [userId]);
  if (!row) return false;
  return verifyPassword(password, String(row.password_hash));
}

export async function revokeUserSessions(userId: number): Promise<void> {
  await run("DELETE FROM sessions WHERE user_id = ?", [userId]);
}
