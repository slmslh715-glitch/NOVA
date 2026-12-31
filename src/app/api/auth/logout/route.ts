import { apiRoute } from "@/lib/api";
import { destroySession, isSameOrigin } from "@/lib/auth";

export const runtime = "nodejs";

export const POST = apiRoute(async (request: Request) => {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Request origin not allowed." }, { status: 403 });
  }
  await destroySession();
  return Response.json({ ok: true });
});
