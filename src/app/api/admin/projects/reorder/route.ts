import { apiRoute } from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { reorderProjects } from "@/lib/queries";
import { firstIssue, reorderSchema } from "@/lib/validation";

export const runtime = "nodejs";

export const POST = apiRoute(async (request: Request) => {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }
  const saved = await reorderProjects(parsed.data.ids);
  if (!saved) {
    return Response.json({ error: "One or more selected projects no longer exist." }, { status: 400 });
  }
  return Response.json({ ok: true });
});
