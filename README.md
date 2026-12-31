# NOVA — Portfolio & Admin Console

Personal portfolio site for showcasing app and web UI design work, with a private admin dashboard for publishing projects, reading inquiries and editing site content.

- **Public site** — dark, cinematic single-page experience (canvas orb, Unbounded + Space Grotesk, scroll-reveal motion, filterable work grid, case-study pages, contact form).
- **Admin console** — dashboard with views chart, project CRUD with image uploads, reorder, messages inbox, site settings and password change.
- **Stack** — Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · libSQL (local SQLite file in dev, Turso in production) · Vercel Blob for uploads in production · Zod.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 for the public site and http://localhost:3000/admin for the console. No cloud services are needed locally: the database is `data/nova.db`, uploads go to `data/uploads/`. Before the first run, create `.env.local` with `ADMIN_USERNAME` and `ADMIN_PASSWORD` (see below) — there is no default password.

Other scripts: `npm run lint`, `npm run typecheck`, `npm run build && npm start`, `npm test` (builds the app and runs the integration tests against isolated temporary databases).

## Admin login

The first admin account is created on first run from `ADMIN_USERNAME` and `ADMIN_PASSWORD` (in `.env.local` locally, or from the hosting environment variables in production). There are no default credentials:

| Variable         | Default    |
| ---------------- | ---------- |
| `ADMIN_USERNAME` | *required* |
| `ADMIN_PASSWORD` | *required* |

If no admin account exists yet and either variable is missing, the app refuses to create one and reports an error naming the missing variables — no fallback password is ever generated.

Sign in at `/admin/login`, then **change the password right away** from **Settings → Security**. The env values are re-applied on every startup (so editing them on Vercel and redeploying updates the login), until you change the password from the console — from then on the console password is stored as a salted scrypt hash in the database and takes priority over the env values.

## Deploy on Vercel (free, $0)

The site is server-rendered (admin, API routes, database, uploads), so it runs on Vercel's free Hobby plan with two free add-ons: **Turso** (cloud SQLite database) and **Vercel Blob** (image storage). The code already supports them — no code changes needed.

| Service      | Free allowance (Hobby)                                    |
| ------------ | --------------------------------------------------------- |
| Vercel       | Hobby plan — no card required                             |
| Turso        | 100 databases, 5 GB storage, 500M row reads / 10M writes per month |
| Vercel Blob  | 1 GB storage, 10 GB data transfer per month               |

1. **Create the database (Turso)** — sign up at https://turso.tech with GitHub, create a database (any region close to your visitors), then copy its **Database URL** (`libsql://…`) and create an **auth token**. Keep both for step 2.
2. **Import the project (Vercel)** — sign up at https://vercel.com with GitHub, choose **Add New → Project**, and import `slmslh715-glitch/NOVA`.
3. **Environment variables** — in the import screen (or Project → Settings → Environment Variables) add:
   - `TURSO_DATABASE_URL` — the `libsql://…` URL from step 1
   - `TURSO_AUTH_TOKEN` — the token from step 1
   - `ADMIN_USERNAME` — e.g. `admin`
   - `ADMIN_PASSWORD` — choose a strong password now (used to seed the admin account on first run)
   - `NEXT_PUBLIC_SITE_URL` — optional, e.g. `https://your-project.vercel.app` (used for social preview links)
4. Click **Deploy**. The first request creates the tables, seeds the demo projects and the admin account into Turso.
5. **Image uploads (Vercel Blob)** — in the project go to **Storage → Create → Blob** (public access), connect it to the project (this adds `BLOB_READ_WRITE_TOKEN` automatically), then redeploy from **Deployments → ⋯ → Redeploy** so the upload routes pick up the token. Without it, uploads return an explicit error on Vercel instead of writing to the ephemeral disk. Uploads go straight from the browser to Blob (so files up to 12 MB work even though serverless request bodies are capped lower): the server issues a short-lived upload token only to a signed-in admin, restricted to JPG, PNG, WebP, GIF or AVIF up to 12 MB, then verifies the uploaded bytes and deletes the file if it is not a real image.
6. Open `https://<your-project>.vercel.app/admin/login` and sign in with the `ADMIN_USERNAME` / `ADMIN_PASSWORD` you set. Change the content from the console — it now lives in Turso, so it is the same for every visitor.

Notes:

- In production the code refuses to start without `TURSO_DATABASE_URL` (serverless disks are not persistent, so a local file would lose data).
- To back up the cloud database, use the Turso dashboard/CLI (`turso db dump`); images live in the Vercel Blob store.
- A custom domain can be added under Vercel → Settings → Domains. Free `.vercel.app` domain works out of the box.

## Data (local development)

`data/` is git-ignored:

- `data/nova.db` — SQLite database (WAL mode): projects, messages, site settings, daily view counts, admin credentials, sessions, rate limits.
- `data/uploads/` — images uploaded from the console, served from `/media/<file>`.

In production these are replaced by Turso (`TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`) and Vercel Blob (`BLOB_READ_WRITE_TOKEN`). `DATA_DIR` can override where the local files live.

Delete `data/nova.db*` to reset local content to the seeded demo projects.

## Using the admin

- **Overview** — totals, views over the last 30 days, recent messages and recently updated projects.
- **Projects** — search, filter by status, publish/unpublish, feature a project, reorder, edit or delete. The editor supports cover + gallery image uploads (JPG, PNG, WebP, GIF, AVIF up to 12 MB), and case-study content written in a simple markdown subset (`##` headings, `###` subheadings, `>` quotes, `-` lists, `**bold**`, `` `code` ``).
- **Messages** — inquiries from the contact form; opening one marks it read. Reply by email, copy the address, toggle read state, or delete.
- **Settings** — brand name, wordmark, tagline, hero stats, bio, contact details, social links, and password. Changes go live immediately.

## Stability notes

- Database access goes through one async libSQL client; multi-statement writes (`reorder`, view tracking, seeding) are atomic batches, and seeding is idempotent so concurrent cold starts cannot duplicate content.
- Login attempts and contact submissions are rate-limited per IP inside the database (works across serverless instances).
- Mutating admin endpoints check same-origin, require the httpOnly session cookie, and validate every payload server-side with Zod.
- Uploads are validated by magic bytes (not extension), size-capped, stored under random UUID names, and on Blob served with `X-Content-Type-Options: nosniff` from the media/local route. On Vercel, files are uploaded directly to Blob and then verified server-side by reading the first bytes; any file in a batch that fails the check is deleted together with the rest of the batch. The local upload path validates every file in a batch before writing any of them (and removes files already written if saving fails), so a rejected batch never leaves orphan files.
