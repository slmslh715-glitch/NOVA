import type { Metadata } from "next";
import { ProjectForm } from "@/components/admin/ProjectForm";
import { listProjects } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "New project" };

export default async function AdminNewProjectPage() {
  const projects = await listProjects({ includeDrafts: true });
  const categories = Array.from(new Set(projects.map((p) => p.category))).filter(Boolean);
  return <ProjectForm mode="create" categories={categories} />;
}
