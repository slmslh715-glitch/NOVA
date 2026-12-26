import type { Metadata } from "next";
import { ProjectsTable, type AdminProjectRow } from "@/components/admin/ProjectsTable";
import { listProjects } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Projects" };

export default async function AdminProjectsPage() {
  const projects = await listProjects({ includeDrafts: true });
  const rows: AdminProjectRow[] = projects.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    category: p.category,
    cover: p.cover,
    featured: p.featured,
    published: p.published,
    views: p.views,
    year: p.year,
    updatedAt: p.updatedAt,
  }));
  return <ProjectsTable projects={rows} />;
}
