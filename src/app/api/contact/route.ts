import { apiRoute } from "@/lib/api";
import { createMessage } from "@/lib/queries";
import { clientIp, hitRateLimit } from "@/lib/rateLimit";
import { contactSchema, firstIssue } from "@/lib/validation";

export const runtime = "nodejs";

export const POST = apiRoute(async (request: Request) => {
  const ip = clientIp(request);
  const limit = await hitRateLimit(`contact:${ip}`, 6, 10 * 60 * 1000);
  if (!limit.allowed) {
    return Response.json(
      { error: "Too many messages sent. Please try again in a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  // Honeypot field: real visitors never fill it.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return Response.json({ ok: true });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }

  const message = await createMessage({
    name: parsed.data.name,
    email: parsed.data.email,
    company: parsed.data.company ?? "",
    projectType: parsed.data.projectType ?? "",
    budget: parsed.data.budget ?? "",
    message: parsed.data.message,
  });

  return Response.json({ ok: true, id: message.id }, { status: 201 });
});
