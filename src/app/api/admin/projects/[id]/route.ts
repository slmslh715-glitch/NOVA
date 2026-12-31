import { apiRoute } from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { deleteProject, getProjectById, updateProject } from "@/lib/queries";
import { slugify } from "@/lib/utils";
import { firstIssue, projectSchema } from "@/lib/validation";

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
  if (!id) return Response.json({ error: "Project not found." }, { status: 404 });
  if (!(await getProjectById(id))) return Response.json({ error: "Project not found." }, { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = projectSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }
  const data = parsed.data;
  const slug = slugify(data.slug || data.title);
  const project = await updateProject(id, { ...data, slug });
  return Response.json({ project });
});

export const DELETE = apiRoute(async (request: Request, ctx: { params: Promise<{ id: string }> }) => {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;
  const { id: rawId } = await ctx.params;
  const id = parseId(rawId);
  if (!id) return Response.json({ error: "Project not found." }, { status: 404 });
  const deleted = await deleteProject(id);
  if (!deleted) return Response.json({ error: "Project not found." }, { status: 404 });
  return Response.json({ ok: true });
});
