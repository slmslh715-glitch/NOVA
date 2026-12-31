import type { MetadataRoute } from "next";
import { listProjects } from "@/lib/queries";
import { absoluteUrl, isoDate } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await listProjects();
  const timestamps = projects
    .map((project) => Date.parse(project.updatedAt))
    .filter((time) => !Number.isNaN(time));
  const latest = timestamps.length > 0 ? new Date(Math.max(...timestamps)) : undefined;

  return [
    { url: absoluteUrl("/"), lastModified: latest, changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/work"), lastModified: latest, changeFrequency: "weekly", priority: 0.9 },
    ...projects.map((project) => ({
      url: absoluteUrl(`/work/${project.slug}`),
      lastModified: isoDate(project.updatedAt) ?? isoDate(project.createdAt),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
