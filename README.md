# NOVA — Portfolio & Admin Console

Personal portfolio site for showcasing app and web UI design work, with a private admin dashboard for publishing projects, reading inquiries and editing site content.

- **Public site** — dark, cinematic single-page experience (custom WebGL-free canvas orb, Unbounded + Space Grotesk, scroll-reveal motion, filterable work grid, case-study pages, contact form).
- **Admin console** — dashboard with views chart, project CRUD with image uploads, drag-free reorder, messages inbox, site settings and password change.
- **Stack** — Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · SQLite (`node:sqlite`) · Zod. No external services required.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 for the public site and http://localhost:3000/admin for the console.

## Production

```bash
npm run build
npm start
```

Other scripts: `npm run lint`, `npm run typecheck`.

## Admin login

The admin account is seeded from `.env.local` on first run:

| Variable         | Default            |
| ---------------- | ------------------ |
| `ADMIN_USERNAME` | `admin`            |
| `ADMIN_PASSWORD` | `nova-admin-2026`  |

Sign in at `/admin/login`, then **change the password right away** from **Settings → Security**. Changing it in the console stores a salted scrypt hash in the database; the env values are only used when no password has been set yet.

Optional: `DATA_DIR` overrides where SQLite and uploads live (defaults to `./data`).

## Data

Everything persists on disk under `data/` (git-ignored):

- `data/nova.db` — SQLite database (WAL mode): projects, messages, site settings, daily view counts, admin credentials.
- `data/uploads/` — images uploaded from the console, served from `/media/<file>`.

Back up by copying the `data/` folder. Delete `data/nova.db*` to reset to the seeded demo content.

## Using the admin

- **Overview** — totals, views over the last 30 days, recent messages and recently updated projects.
- **Projects** — search, filter by status, publish/unpublish, feature a project, reorder, edit or delete. The editor supports cover + gallery image uploads (JPG, PNG, WebP, GIF, AVIF up to 12 MB), and case-study content written in a simple markdown subset (`##` headings, `###` subheadings, `>` quotes, `-` lists, `**bold**`, `` `code` ``).
- **Messages** — inquiries from the contact form; opening one marks it read. Reply by email, copy the address, toggle read state, or delete.
- **Settings** — brand name, wordmark, tagline, hero stats, bio, contact details, social links, and password. Changes go live immediately.

## Stability notes

- SQLite runs in WAL mode with a busy timeout, and multi-statement writes are wrapped in `BEGIN IMMEDIATE` transactions, so concurrent readers and writers don't trip over each other.
- Login attempts and contact submissions are rate-limited per IP inside the database (persists across restarts and works across multiple processes).
- Mutating admin endpoints check same-origin, require the httpOnly session cookie, and validate every payload server-side with Zod.
- Uploads are validated by magic bytes (not extension), size-capped, stored under random UUID names and served with `X-Content-Type-Options: nosniff`.
