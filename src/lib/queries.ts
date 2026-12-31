import type { InStatement, Row } from "@libsql/client";
import { all, batch, get, run } from "./db";
import { normalizeSettings, type Settings } from "./settings";
import { safeJsonParse } from "./utils";

export type Project = {
  id: number;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  cover: string | null;
  gallery: string[];
  tags: string[];
  role: string;
  year: string;
  client: string;
  liveUrl: string;
  repoUrl: string;
  featured: boolean;
  published: boolean;
  sortOrder: number;
  views: number;
  createdAt: string;
  updatedAt: string;
};

export type ProjectInput = Omit<Project, "id" | "sortOrder" | "views" | "createdAt" | "updatedAt">;

export type Message = {
  id: number;
  name: string;
  email: string;
  company: string;
  projectType: string;
  budget: string;
  message: string;
  read: boolean;
  createdAt: string;
};

function mapProject(row: Row): Project {
  const str = (key: string) => (typeof row[key] === "string" ? (row[key] as string) : "");
  return {
    id: Number(row.id),
    slug: str("slug"),
    title: str("title"),
    category: str("category"),
    excerpt: str("excerpt"),
    content: str("content"),
    cover: row.cover ? String(row.cover) : null,
    gallery: safeJsonParse<string[]>(str("gallery"), []).filter((v) => typeof v === "string"),
    tags: safeJsonParse<string[]>(str("tags"), []).filter((v) => typeof v === "string"),
    role: str("role"),
    year: str("year"),
    client: str("client"),
    liveUrl: str("live_url"),
    repoUrl: str("repo_url"),
    featured: Boolean(Number(row.featured)),
    published: Boolean(Number(row.published)),
    sortOrder: Number(row.sort_order ?? 0),
    views: Number(row.views ?? 0),
    createdAt: str("created_at"),
    updatedAt: str("updated_at"),
  };
}

function mapMessage(row: Row): Message {
  return {
    id: Number(row.id),
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    company: String(row.company ?? ""),
    projectType: String(row.project_type ?? ""),
    budget: String(row.budget ?? ""),
    message: String(row.message ?? ""),
    read: Boolean(Number(row.read)),
    createdAt: String(row.created_at ?? ""),
  };
}

/* ------------------------------- Projects ------------------------------- */

export async function listProjects(opts: { includeDrafts?: boolean } = {}): Promise<Project[]> {
  const where = opts.includeDrafts ? "" : "WHERE published = 1";
  const rows = await all(`SELECT * FROM projects ${where} ORDER BY sort_order ASC, id ASC`);
  return rows.map(mapProject);
}

export async function getProjectBySlug(slug: string, opts: { includeDrafts?: boolean } = {}): Promise<Project | null> {
  const where = opts.includeDrafts ? "slug = ?" : "slug = ? AND published = 1";
  const row = await get(`SELECT * FROM projects WHERE ${where}`, [slug]);
  return row ? mapProject(row) : null;
}

export async function getProjectById(id: number): Promise<Project | null> {
  const row = await get("SELECT * FROM projects WHERE id = ?", [id]);
  return row ? mapProject(row) : null;
}

export async function getNextProject(slug: string): Promise<Project | null> {
  const list = await listProjects();
  if (list.length < 2) return null;
  const index = list.findIndex((p) => p.slug === slug);
  if (index === -1) return list[0];
  return list[(index + 1) % list.length];
}

export async function getProjectCategories(): Promise<string[]> {
  const rows = await all("SELECT DISTINCT category FROM projects WHERE published = 1 ORDER BY category ASC");
  return rows.map((r) => String(r.category)).filter(Boolean);
}

async function uniqueSlug(slug: string, excludeId?: number): Promise<string> {
  let candidate = slug;
  let n = 2;
  for (;;) {
    const row = await get("SELECT id FROM projects WHERE slug = ?", [candidate]);
    if (!row || (excludeId && Number(row.id) === excludeId)) return candidate;
    candidate = `${slug}-${n++}`;
  }
}

export async function createProject(input: ProjectInput): Promise<Project> {
  const now = new Date().toISOString();
  const slug = await uniqueSlug(input.slug);
  const orderRow = await get("SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM projects");
  const nextOrder = Number(orderRow?.n ?? 1);
  const result = await run(
    `INSERT INTO projects
      (slug, title, category, excerpt, content, cover, gallery, tags, role, year, client, live_url, repo_url, featured, published, sort_order, views, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    [
      slug,
      input.title,
      input.category,
      input.excerpt,
      input.content,
      input.cover,
      JSON.stringify(input.gallery),
      JSON.stringify(input.tags),
      input.role,
      input.year,
      input.client,
      input.liveUrl,
      input.repoUrl,
      input.featured ? 1 : 0,
      input.published ? 1 : 0,
      nextOrder,
      now,
      now,
    ],
  );
  return (await getProjectById(result.lastInsertRowid))!;
}

export async function updateProject(id: number, input: ProjectInput): Promise<Project | null> {
  const existing = await getProjectById(id);
  if (!existing) return null;
  const slug = await uniqueSlug(input.slug, id);
  await run(
    `UPDATE projects SET
       slug = ?, title = ?, category = ?, excerpt = ?, content = ?, cover = ?, gallery = ?, tags = ?,
       role = ?, year = ?, client = ?, live_url = ?, repo_url = ?, featured = ?, published = ?, updated_at = ?
     WHERE id = ?`,
    [
      slug,
      input.title,
      input.category,
      input.excerpt,
      input.content,
      input.cover,
      JSON.stringify(input.gallery),
      JSON.stringify(input.tags),
      input.role,
      input.year,
      input.client,
      input.liveUrl,
      input.repoUrl,
      input.featured ? 1 : 0,
      input.published ? 1 : 0,
      new Date().toISOString(),
      id,
    ],
  );
  return getProjectById(id);
}

export async function setProjectFlags(
  id: number,
  flags: { published?: boolean; featured?: boolean },
): Promise<Project | null> {
  const existing = await getProjectById(id);
  if (!existing) return null;
  const published = flags.published ?? existing.published;
  const featured = flags.featured ?? existing.featured;
  await run("UPDATE projects SET published = ?, featured = ?, updated_at = ? WHERE id = ?", [
    published ? 1 : 0,
    featured ? 1 : 0,
    new Date().toISOString(),
    id,
  ]);
  return getProjectById(id);
}

export async function deleteProject(id: number): Promise<boolean> {
  const result = await run("DELETE FROM projects WHERE id = ?", [id]);
  return result.changes > 0;
}

export async function reorderProjects(ids: number[]): Promise<boolean> {
  if (!ids.length) return false;
  const unique = [...new Set(ids)];
  const placeholders = unique.map(() => "?").join(", ");
  const existing = await all(`SELECT id FROM projects WHERE id IN (${placeholders})`, unique);
  if (existing.length !== unique.length) return false;
  const statements: InStatement[] = ids.map((id, index) => ({
    sql: "UPDATE projects SET sort_order = ? WHERE id = ?",
    args: [index + 1, id],
  }));
  await batch(statements, "write");
  return true;
}

export async function incrementView(slug: string): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10);
  const [update] = await batch(
    [
      { sql: "UPDATE projects SET views = views + 1 WHERE slug = ? AND published = 1", args: [slug] },
      {
        sql: `INSERT INTO daily_views (day, count)
              SELECT ?, 1
              WHERE EXISTS (SELECT 1 FROM projects WHERE slug = ? AND published = 1)
              ON CONFLICT(day) DO UPDATE SET count = count + 1`,
        args: [day, slug],
      },
    ],
    "write",
  );
  return update.rowsAffected > 0;
}

/* ------------------------------- Settings ------------------------------- */

export async function getSettings(): Promise<Settings> {
  const row = await get("SELECT value FROM settings WHERE key = 'site'");
  return normalizeSettings(safeJsonParse<unknown>(row ? String(row.value) : null, {}));
}

export async function saveSettings(next: Settings): Promise<Settings> {
  await run("INSERT OR REPLACE INTO settings (key, value) VALUES ('site', ?)", [JSON.stringify(next)]);
  return getSettings();
}

/* ------------------------------- Messages ------------------------------- */

export async function listMessages(limit = 200): Promise<Message[]> {
  const rows = await all("SELECT * FROM messages ORDER BY created_at DESC, id DESC LIMIT ?", [limit]);
  return rows.map(mapMessage);
}

export async function createMessage(input: Omit<Message, "id" | "read" | "createdAt">): Promise<Message> {
  const result = await run(
    "INSERT INTO messages (name, email, company, project_type, budget, message, read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)",
    [input.name, input.email, input.company, input.projectType, input.budget, input.message, new Date().toISOString()],
  );
  const row = await get("SELECT * FROM messages WHERE id = ?", [result.lastInsertRowid]);
  return mapMessage(row!);
}

export async function setMessageRead(id: number, read: boolean): Promise<boolean> {
  const result = await run("UPDATE messages SET read = ? WHERE id = ?", [read ? 1 : 0, id]);
  return result.changes > 0;
}

export async function deleteMessage(id: number): Promise<boolean> {
  const result = await run("DELETE FROM messages WHERE id = ?", [id]);
  return result.changes > 0;
}

/* ------------------------------- Dashboard ------------------------------ */

export async function getDashboardStats() {
  const count = async (sql: string) => Number((await get(sql))?.c ?? 0);

  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 13);
  const sinceDay = since.toISOString().slice(0, 10);

  const [totalProjects, published, featured, totalViewsRow, unread, totalMessages, dailyRows, topRows, recentMessages] =
    await Promise.all([
      count("SELECT COUNT(*) AS c FROM projects"),
      count("SELECT COUNT(*) AS c FROM projects WHERE published = 1"),
      count("SELECT COUNT(*) AS c FROM projects WHERE featured = 1"),
      get("SELECT COALESCE(SUM(views), 0) AS c FROM projects"),
      count("SELECT COUNT(*) AS c FROM messages WHERE read = 0"),
      count("SELECT COUNT(*) AS c FROM messages"),
      all("SELECT day, count FROM daily_views WHERE day >= ? ORDER BY day ASC", [sinceDay]),
      all("SELECT id, title, slug, cover, category, views, published FROM projects ORDER BY views DESC LIMIT 5"),
      listMessages(4),
    ]);

  const totalViews = Number(totalViewsRow?.c ?? 0);
  const byDay = new Map(dailyRows.map((r) => [String(r.day), Number(r.count)]));
  const viewsByDay: Array<{ day: string; count: number }> = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    viewsByDay.push({ day: key, count: byDay.get(key) ?? 0 });
  }

  const topProjects = topRows.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    slug: String(r.slug),
    cover: r.cover ? String(r.cover) : null,
    category: String(r.category),
    views: Number(r.views),
    published: Boolean(Number(r.published)),
  }));

  return {
    totalProjects,
    published,
    drafts: totalProjects - published,
    featured,
    totalViews,
    unread,
    totalMessages,
    viewsByDay,
    topProjects,
    recentMessages,
  };
}
