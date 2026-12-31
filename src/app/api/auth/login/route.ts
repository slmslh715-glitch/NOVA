import { apiRoute } from "@/lib/api";
import { authenticate, createSession, isSameOrigin } from "@/lib/auth";
import { clientIp, hitRateLimit, resetRateLimit } from "@/lib/rateLimit";
import { firstIssue, loginSchema } from "@/lib/validation";

export const runtime = "nodejs";

export const POST = apiRoute(async (request: Request) => {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Request origin not allowed." }, { status: 403 });
  }
  const key = `login:${clientIp(request)}`;
  const limit = await hitRateLimit(key, 8, 10 * 60 * 1000);
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return Response.json(
      { error: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }

  const user = await authenticate(parsed.data.username, parsed.data.password);
  if (!user) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    return Response.json({ error: "Incorrect username or password." }, { status: 401 });
  }

  await createSession(user.id);
  await resetRateLimit(key);
  return Response.json({ ok: true, username: user.username });
});
