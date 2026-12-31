import { apiRoute } from "@/lib/api";
import { incrementView } from "@/lib/queries";
import { clientIp, hitRateLimit } from "@/lib/rateLimit";

export const runtime = "nodejs";

export const POST = apiRoute(async (request: Request) => {
  const limit = await hitRateLimit(`track:${clientIp(request)}`, 60, 60 * 1000);
  if (!limit.allowed) return Response.json({ ok: false }, { status: 429 });

  let body: { slug?: unknown };
  try {
    body = (await request.json()) as { slug?: unknown };
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  const slug = typeof body.slug === "string" ? body.slug.slice(0, 120) : "";
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return Response.json({ ok: false }, { status: 400 });
  }
  await incrementView(slug);
  return Response.json({ ok: true });
});
