import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectForm } from "@/components/admin/ProjectForm";
import { getProjectById, listProjects } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Edit project" };

export default async function AdminEditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  const project = Number.isInteger(id) && id > 0 ? await getProjectById(id) : null;
  if (!project) notFound();

  const projects = await listProjects({ includeDrafts: true });
  const categories = Array.from(new Set(projects.map((p) => p.category))).filter(Boolean);
  return <ProjectForm key={project.id} mode="edit" project={project} categories={categories} />;
}
