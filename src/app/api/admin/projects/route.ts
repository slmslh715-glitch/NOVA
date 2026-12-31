import { apiRoute } from "@/lib/api";
import { requireApiAdmin } from "@/lib/auth";
import { createProject, listProjects } from "@/lib/queries";
import { slugify } from "@/lib/utils";
import { firstIssue, projectSchema } from "@/lib/validation";

export const runtime = "nodejs";

export const GET = apiRoute(async (request: Request) => {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;
  return Response.json({ projects: await listProjects({ includeDrafts: true }) });
});

export const POST = apiRoute(async (request: Request) => {
  const auth = await requireApiAdmin(request);
  if (auth.error) return auth.error;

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
  if (!data.title || !data.slug) data.slug = slugify(data.slug || data.title);
  if (!data.slug) data.slug = slugify(data.title);

  const project = await createProject({ ...data, slug: data.slug });
  return Response.json({ project }, { status: 201 });
});
