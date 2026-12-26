import { destroySession, isSameOrigin } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Request origin not allowed." }, { status: 403 });
  }
  await destroySession();
  return Response.json({ ok: true });
}
