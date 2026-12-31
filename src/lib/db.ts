import {
  createClient,
  type Client,
  type InArgs,
  type InStatement,
  type ResultSet,
  type Row,
} from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { hashPassword, verifyPassword } from "./password";
import { DEFAULT_SETTINGS } from "./settings";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = path.join(DATA_DIR, "nova.db");

const globalStore = globalThis as unknown as {
  __novaClient?: Client;
  __novaReady?: Promise<void>;
};

export type { Row };

const SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)`,
  `CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Web Design',
    excerpt TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    cover TEXT,
    gallery TEXT NOT NULL DEFAULT '[]',
    tags TEXT NOT NULL DEFAULT '[]',
    role TEXT NOT NULL DEFAULT '',
    year TEXT NOT NULL DEFAULT '',
    client TEXT NOT NULL DEFAULT '',
    live_url TEXT NOT NULL DEFAULT '',
    repo_url TEXT NOT NULL DEFAULT '',
    featured INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    views INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_projects_order ON projects(published, sort_order, id)`,
  `CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    company TEXT NOT NULL DEFAULT '',
    project_type TEXT NOT NULL DEFAULT '',
    budget TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS daily_views (
    day TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY,
    count INTEGER NOT NULL,
    reset_at INTEGER NOT NULL
  )`,
];

function usesRemoteDb(): boolean {
  return Boolean(process.env.TURSO_DATABASE_URL);
}

export function getClient(): Client {
  if (!globalStore.__novaClient) {
    const url = process.env.TURSO_DATABASE_URL;
    if (url) {
      globalStore.__novaClient = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
    } else {
      if (process.env.VERCEL) {
        throw new Error("TURSO_DATABASE_URL is not configured. Add the Turso database URL and token in the project settings.");
      }
      fs.mkdirSync(DATA_DIR, { recursive: true });
      globalStore.__novaClient = createClient({ url: pathToFileURL(DB_PATH).href });
    }
  }
  return globalStore.__novaClient;
}

export function ready(): Promise<void> {
  if (!globalStore.__novaReady) {
    globalStore.__novaReady = init().catch((error) => {
      globalStore.__novaReady = undefined;
      throw error;
    });
  }
  return globalStore.__novaReady;
}

async function init(): Promise<void> {
  const client = getClient();
  if (!usesRemoteDb()) {
    await client.execute("PRAGMA journal_mode = WAL");
  }
  await client.batch(SCHEMA, "write");
  await seed(client);
}

export async function all(sql: string, args: InArgs = []): Promise<Row[]> {
  await ready();
  const result = await getClient().execute({ sql, args });
  return result.rows;
}

export async function get(sql: string, args: InArgs = []): Promise<Row | undefined> {
  const rows = await all(sql, args);
  return rows[0];
}

export async function run(sql: string, args: InArgs = []): Promise<{ changes: number; lastInsertRowid: number }> {
  await ready();
  const result = await getClient().execute({ sql, args });
  return { changes: result.rowsAffected, lastInsertRowid: Number(result.lastInsertRowid ?? 0) };
}

export async function batch(statements: InStatement[], mode: "read" | "write" = "write"): Promise<ResultSet[]> {
  await ready();
  return getClient().batch(statements, mode);
}

async function seed(client: Client): Promise<void> {
  const envUsername = process.env.ADMIN_USERNAME?.trim();
  const envPassword = process.env.ADMIN_PASSWORD;
  const users = await client.execute("SELECT id, username, password_hash FROM users ORDER BY id LIMIT 1");
  if (users.rows.length === 0) {
    if (!envUsername || !envPassword) {
      throw new Error(
        "No admin account exists yet and ADMIN_USERNAME / ADMIN_PASSWORD are not both set. " +
          "Set both environment variables to create the first admin account, then restart the app. " +
          "No default password is ever created.",
      );
    }
    await client.execute({
      sql: "INSERT OR IGNORE INTO users (username, password_hash, created_at) VALUES (?, ?, ?)",
      args: [envUsername, hashPassword(envPassword), new Date().toISOString()],
    });
  } else if (envUsername && envPassword) {
    // Env credentials stay authoritative until the password is changed in the console.
    const customized = await client.execute("SELECT value FROM settings WHERE key = 'admin_customized'");
    const row = users.rows[0];
    if (
      customized.rows.length === 0 &&
      (String(row.username) !== envUsername || !verifyPassword(envPassword, String(row.password_hash)))
    ) {
      await client.execute({
        sql: "UPDATE users SET username = ?, password_hash = ? WHERE id = ?",
        args: [envUsername, hashPassword(envPassword), row.id],
      });
      await client.execute("DELETE FROM sessions");
    }
  }

  const seeded = await client.execute("SELECT value FROM settings WHERE key = 'seeded'");
  if (seeded.rows.length === 0) await seedContent(client);
}

async function seedContent(client: Client): Promise<void> {
  const existing = await client.execute("SELECT COUNT(*) AS c FROM projects");
  const statements: InStatement[] = [
    { sql: "INSERT OR IGNORE INTO settings (key, value) VALUES ('site', ?)", args: [JSON.stringify(DEFAULT_SETTINGS)] },
  ];

  if (Number(existing.rows[0]?.c ?? 0) === 0) {
    const now = new Date().toISOString();
    const projects = [
      {
        slug: "pulse-health-app",
        title: "Pulse — Health Companion App",
        category: "Mobile App",
        excerpt: "A calm, glanceable health companion that turns daily vitals into a story you can actually read.",
        cover: "/demo/pulse.jpg",
        tags: ["iOS", "SwiftUI", "HealthKit", "Design System"],
        role: "Product Design · iOS Development",
        year: "2026",
        client: "Self-initiated",
        featured: 1,
        views: 184,
        content: `## The brief

Most health apps drown people in numbers. Pulse had one job: make someone understand how they are doing in under three seconds — and give them a reason to come back tomorrow.

## Approach

- **One hero metric per screen.** Heart rate, blood pressure and sleep each get their own quiet space instead of competing in a dense dashboard.
- **A soft, glassy surface language.** Frosted cards float over a pale blue canvas so readings feel light rather than clinical.
- **Status in plain words.** Every measurement is labelled Normal, Low or Elevated, so colour is never the only signal.
- **A weekly rhythm.** The overview chart highlights today with a single blue column, making progress visible without gamification.

## Outcome

The prototype tested with 12 users reached a 92% task success rate for "find your latest blood pressure reading". The component library built for the app — cards, chips, sparklines and status pills — now powers two more products in the same family.`,
      },
      {
        slug: "mind-blown-portfolio",
        title: "Mind Blown — Portfolio Experience",
        category: "Web Design",
        excerpt: "A cinematic one-page portfolio built around a hypnotic centrepiece and typography that refuses to whisper.",
        cover: "/demo/mindblown.jpg",
        tags: ["Next.js", "Motion", "Art Direction"],
        role: "Art Direction · Web Development",
        year: "2026",
        client: "Studio collaboration",
        featured: 1,
        views: 231,
        content: `## The brief

A graphic designer wanted a portfolio that felt like walking into a dark room with one spotlight. No grids of thumbnails, no template hero — just a strong point of view and a clear way to start a conversation.

## Approach

- **Design the silence first.** A near-black canvas, one ghost wordmark and a single cyan light source give the page its atmosphere before any content appears.
- **Split the headline around the subject.** The name frames the central figure, so the eye lands on the work first and reads second.
- **Motion with weight.** Sections reveal with short, deliberate transitions; nothing loops, nothing begs for attention.
- **Proof, not decoration.** A slim strip of numbers — clients, projects, tools, years — answers the visitor's first question without leaving the fold.

## Outcome

Average time on page doubled compared to the designer's previous site, and enquiries now arrive with a clearer idea of the style and scope of work.`,
      },
      {
        slug: "pando-spatial-store",
        title: "Pando — Spatial Storefront",
        category: "Web Design",
        excerpt: "An e-commerce concept for a mixed-reality headset that sells the feeling of stepping beyond reality.",
        cover: "/demo/pando.jpg",
        tags: ["E-commerce", "3D", "Prototyping"],
        role: "UX Design · Front-end Engineering",
        year: "2025",
        client: "Concept study",
        featured: 1,
        views: 167,
        content: `## The brief

Hardware is hard to sell in a flat grid. Pando explores how a premium spatial-computing product could be presented online with the same drama as a launch keynote.

## Approach

- **A single oversized stage.** The product floats in a dark olive-black room, lit like a studio shot, while the headline anchors the lower left.
- **Rounded framing.** Soft panels carve the viewport into zones — navigation, hero, proof — without feeling like a dashboard.
- **Proof at the point of decision.** A compact row of user thumbnails and a "+20" chip sit next to the collections link, answering "who else uses this?" right where it matters.
- **Editing down.** Every element earns its place; the CTA is the only saturated control on the page.

## Outcome

A five-second unmoderated test showed visitors could describe the product's positioning after a single glance at the hero. The layout became a reusable launch template for two more devices.`,
      },
      {
        slug: "lumen-finance-dashboard",
        title: "Lumen — Finance Dashboard",
        category: "Web Design",
        excerpt: "A dark, quiet analytics workspace that makes portfolio movement feel obvious at a glance.",
        cover: "/demo/lumen.png",
        tags: ["SaaS", "Dashboard", "Data Viz", "Design System"],
        role: "Product Design · Design System",
        year: "2025",
        client: "Fintech startup",
        featured: 0,
        views: 142,
        content: `## The brief

Lumen's users check their portfolio for a few seconds, several times a day. The dashboard needed to answer "how am I doing?" instantly and then get out of the way.

## Approach

- **One dominant chart.** The portfolio curve owns the centre of the screen; secondary metrics live in compact glass cards that never compete with it.
- **Quiet chrome.** Navigation collapses to icons, labels use tabular figures, and blue is spent only on data and active state.
- **Depth instead of borders.** Soft glows and layered charcoal surfaces separate regions without heavy dividers.
- **A consistent data language.** Every sparkline, bar and pill shares the same geometry and easing, so new widgets feel native on day one.

## Outcome

The redesigned workspace cut the average time to read portfolio status from 14 seconds to under 5 in usability testing, and the token set now drives Lumen's mobile app as well.`,
      },
      {
        slug: "aster-fashion-app",
        title: "Aster — Fashion Commerce App",
        category: "Mobile App",
        excerpt: "An editorial shopping experience where the product photography leads and the interface follows.",
        cover: "/demo/aster.png",
        tags: ["iOS", "E-commerce", "Editorial", "Prototyping"],
        role: "UI Design · Prototyping",
        year: "2024",
        client: "Aster Studio",
        featured: 0,
        views: 118,
        content: `## The brief

Aster sells a small collection of considered wardrobe staples. Their app had to feel like a printed lookbook that happens to let you check out in two taps.

## Approach

- **Photography first.** Full-bleed imagery runs edge to edge; controls sit on warm oat surfaces below each image.
- **A serif voice, a sans whisper.** Display serif carries product names and pricing; small geometric sans handles labels and actions.
- **Calm commerce.** Cart and checkout use the same restrained palette — one olive CTA, generous spacing, no urgency tricks.
- **Values where they belong.** Material and carbon-neutral notes sit quietly under the checkout button, close to the decision.

## Outcome

Testers described the flow as "browsing a boutique" rather than "using an app". The product page pattern was adopted across the full catalogue.`,
      },
      {
        slug: "forma-design-system",
        title: "Forma — Design System & Identity",
        category: "Design System",
        excerpt: "A compact identity and component library built around one idea: clarity is a material.",
        cover: "/demo/forma.png",
        tags: ["Branding", "Design Tokens", "Figma", "Documentation"],
        role: "Brand Identity · Design Systems",
        year: "2024",
        client: "Forma Labs",
        featured: 0,
        views: 96,
        content: `## The brief

Forma Labs had four products, three visual languages and no shared vocabulary. They asked for a brand and a system that could make everything feel like one family.

## Approach

- **A geometric wordmark with a cut.** The custom letterforms drop their crossbars to suggest forward motion at small sizes.
- **Material metaphors.** Brushed metal, frosted glass and a single blue orb became recurring 3D motifs for hero moments.
- **Tokens before components.** Colour, spacing, radius and type scales were defined once as tokens, then mapped to Figma variables and CSS custom properties.
- **Documentation people read.** Every component page opens with a one-line rule, a do/don't pair and a live example.

## Outcome

New marketing pages now ship in days instead of weeks, and the four products share a single component library with 40+ audited components.`,
      },
    ];

    const order: Record<string, number> = { "pando-spatial-store": 1, "mind-blown-portfolio": 2, "pulse-health-app": 3 };
    projects.forEach((p, index) => {
      const sortOrder = order[p.slug] ?? index + 1;
      statements.push({
        sql: `INSERT OR IGNORE INTO projects
          (slug, title, category, excerpt, content, cover, gallery, tags, role, year, client, live_url, repo_url, featured, published, sort_order, views, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '', ?, 1, ?, ?, ?, ?)`,
        args: [
          p.slug,
          p.title,
          p.category,
          p.excerpt,
          p.content,
          p.cover,
          JSON.stringify([]),
          JSON.stringify(p.tags),
          p.role,
          p.year,
          p.client,
          p.featured,
          sortOrder,
          p.views,
          now,
          now,
        ],
      });
    });

    // Seed a light 14-day view history so the dashboard chart is not empty on day one.
    const viewsByDay = [4, 6, 5, 9, 8, 12, 10, 7, 11, 14, 13, 18, 16, 21];
    const today = new Date();
    viewsByDay.forEach((count, i) => {
      const d = new Date(today);
      d.setUTCDate(d.getUTCDate() - (viewsByDay.length - 1 - i));
      statements.push({
        sql: "INSERT INTO daily_views (day, count) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET count = excluded.count",
        args: [d.toISOString().slice(0, 10), count],
      });
    });
  }

  statements.push({ sql: "INSERT OR REPLACE INTO settings (key, value) VALUES ('seeded', '1')", args: [] });
  await client.batch(statements, "write");
}
