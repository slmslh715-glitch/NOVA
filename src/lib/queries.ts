import { getDb, withTransaction } from "./db";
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

type Row = Record<string, unknown>;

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

export function listProjects(opts: { includeDrafts?: boolean } = {}): Project[] {
  const db = getDb();
  const where = opts.includeDrafts ? "" : "WHERE published = 1";
  const rows = db
    .prepare(`SELECT * FROM projects ${where} ORDER BY sort_order ASC, id ASC`)
    .all() as Row[];
  return rows.map(mapProject);
}

export function getProjectBySlug(slug: string, opts: { includeDrafts?: boolean } = {}): Project | null {
  const db = getDb();
  const where = opts.includeDrafts ? "slug = ?" : "slug = ? AND published = 1";
  const row = db.prepare(`SELECT * FROM projects WHERE ${where}`).get(slug) as Row | undefined;
  return row ? mapProject(row) : null;
}

export function getProjectById(id: number): Project | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM projects WHERE id = ?").get(id) as Row | undefined;
  return row ? mapProject(row) : null;
}

export function getNextProject(slug: string): Project | null {
  const list = listProjects();
  if (list.length < 2) return null;
  const index = list.findIndex((p) => p.slug === slug);
  if (index === -1) return list[0];
  return list[(index + 1) % list.length];
}

export function getProjectCategories(): string[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT DISTINCT category FROM projects WHERE published = 1 ORDER BY category ASC")
    .all() as Row[];
  return rows.map((r) => String(r.category)).filter(Boolean);
}

function uniqueSlug(slug: string, excludeId?: number): string {
  const db = getDb();
  let candidate = slug;
  let n = 2;
  for (;;) {
    const row = db.prepare("SELECT id FROM projects WHERE slug = ?").get(candidate) as Row | undefined;
    if (!row || (excludeId && Number(row.id) === excludeId)) return candidate;
    candidate = `${slug}-${n++}`;
  }
}

export function createProject(input: ProjectInput): Project {
  const db = getDb();
  const now = new Date().toISOString();
  const slug = uniqueSlug(input.slug);
  const nextOrder = Number(
    (db.prepare("SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM projects").get() as Row).n,
  );
  const result = db
    .prepare(
      `INSERT INTO projects
        (slug, title, category, excerpt, content, cover, gallery, tags, role, year, client, live_url, repo_url, featured, published, sort_order, views, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    )
    .run(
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
    );
  return getProjectById(Number(result.lastInsertRowid))!;
}

export function updateProject(id: number, input: ProjectInput): Project | null {
  const db = getDb();
  const existing = getProjectById(id);
  if (!existing) return null;
  const slug = uniqueSlug(input.slug, id);
  db.prepare(
    `UPDATE projects SET
       slug = ?, title = ?, category = ?, excerpt = ?, content = ?, cover = ?, gallery = ?, tags = ?,
       role = ?, year = ?, client = ?, live_url = ?, repo_url = ?, featured = ?, published = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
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
  );
  return getProjectById(id);
}

export function setProjectFlags(
  id: number,
  flags: { published?: boolean; featured?: boolean },
): Project | null {
  const db = getDb();
  const existing = getProjectById(id);
  if (!existing) return null;
  const published = flags.published ?? existing.published;
  const featured = flags.featured ?? existing.featured;
  db.prepare("UPDATE projects SET published = ?, featured = ?, updated_at = ? WHERE id = ?").run(
    published ? 1 : 0,
    featured ? 1 : 0,
    new Date().toISOString(),
    id,
  );
  return getProjectById(id);
}

export function deleteProject(id: number): boolean {
  const db = getDb();
  const result = db.prepare("DELETE FROM projects WHERE id = ?").run(id);
  return Number(result.changes) > 0;
}

export function reorderProjects(ids: number[]): void {
  withTransaction((db) => {
    const stmt = db.prepare("UPDATE projects SET sort_order = ? WHERE id = ?");
    ids.forEach((id, index) => stmt.run(index + 1, id));
  });
}

export function incrementView(slug: string): void {
  const day = new Date().toISOString().slice(0, 10);
  withTransaction((tx) => {
    tx.prepare("UPDATE projects SET views = views + 1 WHERE slug = ? AND published = 1").run(slug);
    tx.prepare(
      `INSERT INTO daily_views (day, count) VALUES (?, 1)
       ON CONFLICT(day) DO UPDATE SET count = count + 1`,
    ).run(day);
  });
}

/* ------------------------------- Settings ------------------------------- */

export function getSettings(): Settings {
  const db = getDb();
  const row = db.prepare("SELECT value FROM settings WHERE key = 'site'").get() as Row | undefined;
  return normalizeSettings(safeJsonParse<unknown>(row ? String(row.value) : null, {}));
}

export function saveSettings(next: Settings): Settings {
  const db = getDb();
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('site', ?)").run(JSON.stringify(next));
  return getSettings();
}

/* ------------------------------- Messages ------------------------------- */

export function listMessages(limit = 200): Message[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM messages ORDER BY created_at DESC, id DESC LIMIT ?").all(limit) as Row[];
  return rows.map(mapMessage);
}

export function createMessage(input: Omit<Message, "id" | "read" | "createdAt">): Message {
  const db = getDb();
  const result = db
    .prepare(
      "INSERT INTO messages (name, email, company, project_type, budget, message, read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)",
    )
    .run(input.name, input.email, input.company, input.projectType, input.budget, input.message, new Date().toISOString());
  const row = db.prepare("SELECT * FROM messages WHERE id = ?").get(Number(result.lastInsertRowid)) as Row;
  return mapMessage(row);
}

export function setMessageRead(id: number, read: boolean): boolean {
  const db = getDb();
  const result = db.prepare("UPDATE messages SET read = ? WHERE id = ?").run(read ? 1 : 0, id);
  return Number(result.changes) > 0;
}

export function deleteMessage(id: number): boolean {
  const db = getDb();
  const result = db.prepare("DELETE FROM messages WHERE id = ?").run(id);
  return Number(result.changes) > 0;
}

/* ------------------------------- Dashboard ------------------------------ */

export function getDashboardStats() {
  const db = getDb();
  const count = (sql: string, ...params: Array<string | number>) =>
    Number((db.prepare(sql).get(...params) as Row).c ?? 0);

  const totalProjects = count("SELECT COUNT(*) AS c FROM projects");
  const published = count("SELECT COUNT(*) AS c FROM projects WHERE published = 1");
  const featured = count("SELECT COUNT(*) AS c FROM projects WHERE featured = 1");
  const totalViews = Number(
    (db.prepare("SELECT COALESCE(SUM(views), 0) AS c FROM projects").get() as Row).c ?? 0,
  );
  const unread = count("SELECT COUNT(*) AS c FROM messages WHERE read = 0");
  const totalMessages = count("SELECT COUNT(*) AS c FROM messages");

  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 13);
  const sinceDay = since.toISOString().slice(0, 10);
  const rows = db
    .prepare("SELECT day, count FROM daily_views WHERE day >= ? ORDER BY day ASC")
    .all(sinceDay) as Row[];
  const byDay = new Map(rows.map((r) => [String(r.day), Number(r.count)]));
  const viewsByDay: Array<{ day: string; count: number }> = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    viewsByDay.push({ day: key, count: byDay.get(key) ?? 0 });
  }

  const topProjects = (db
    .prepare("SELECT id, title, slug, cover, category, views, published FROM projects ORDER BY views DESC LIMIT 5")
    .all() as Row[]).map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    slug: String(r.slug),
    cover: r.cover ? String(r.cover) : null,
    category: String(r.category),
    views: Number(r.views),
    published: Boolean(Number(r.published)),
  }));

  const recentMessages = listMessages(4);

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
