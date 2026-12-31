import { apiRoute } from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { getProjectById, setProjectFlags } from "@/lib/queries";

export const runtime = "nodejs";

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export const POST = apiRoute(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;
  const { id: rawId } = await ctx.params;
  const id = parseId(rawId);
  if (!id) return Response.json({ error: "Project not found." }, { status: 404 });
  if (!(await getProjectById(id))) return Response.json({ error: "Project not found." }, { status: 404 });

  let body: { published?: unknown; featured?: unknown };
  try {
    body = (await request.json()) as { published?: unknown; featured?: unknown };
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const flags: { published?: boolean; featured?: boolean } = {};
  if (typeof body.published === "boolean") flags.published = body.published;
  if (typeof body.featured === "boolean") flags.featured = body.featured;
  if (flags.published === undefined && flags.featured === undefined) {
    return Response.json({ error: "Nothing to update." }, { status: 400 });
  }

  const project = await setProjectFlags(id, flags);
  return Response.json({ project });
});
