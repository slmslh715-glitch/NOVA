import { apiRoute } from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { deleteMessage, setMessageRead } from "@/lib/queries";

export const runtime = "nodejs";

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export const PATCH = apiRoute(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;
  const { id: rawId } = await ctx.params;
  const id = parseId(rawId);
  if (!id) return Response.json({ error: "Message not found." }, { status: 404 });

  let body: { read?: unknown };
  try {
    body = (await request.json()) as { read?: unknown };
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const ok = await setMessageRead(id, Boolean(body.read));
  if (!ok) return Response.json({ error: "Message not found." }, { status: 404 });
  return Response.json({ ok: true });
});

export const DELETE = apiRoute(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;
  const { id: rawId } = await ctx.params;
  const id = parseId(rawId);
  if (!id) return Response.json({ error: "Message not found." }, { status: 404 });
  const ok = await deleteMessage(id);
  if (!ok) return Response.json({ error: "Message not found." }, { status: 404 });
  return Response.json({ ok: true });
});
