import type { Metadata } from "next";
import { ProjectForm } from "@/components/admin/ProjectForm";
import { listProjects } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "New project" };

export default function AdminNewProjectPage() {
  const categories = Array.from(new Set(listProjects({ includeDrafts: true }).map((p) => p.category))).filter(Boolean);
  return <ProjectForm mode="create" categories={categories} />;
}
