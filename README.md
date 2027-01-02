# A Plus TJ

**A web app for running a cram school (an after-school tutoring center).** Owners and staff use it to manage classes, students, parents, teachers, class sessions, attendance, and homework in one place instead of spreadsheets and paper sign-in sheets.

## Why it exists

A small tutoring school juggles a lot of moving parts: which students are in which class, when each class meets, who showed up this week, and what homework is due. That information usually lives in scattered spreadsheets, so answering simple questions ("Who missed Wednesday's English class?", "Which assignments are overdue?") takes real effort.

A Plus keeps that information in one database behind a staff-only web interface:

- **Owners/administrators** manage people, classes, schedules, and assignments.
- **Teachers** can look everything up and record attendance for the sessions they teach, but change nothing else.
- Anyone else who signs in is turned away.

## Key features

- **Class management**: create classes with a teacher, grade level, capacity, and weekly timetable, and see at a glance how full each class is.
- **Student, parent, and staff directories**: searchable, sortable tables with CSV export; student, parent and staff profiles with contact details (email and phone are clickable), and school and enrollment details for students.
- **Enrollment**: enroll a student in a class from the student page, unenroll them with a last day that stays on record, and correct dates. A full class or a repeated enrollment is refused.
- **Class sessions**: schedule individual class meetings, reschedule or delete them, and filter by the last 7 days, this month, or year to date.
- **Attendance**: a weekly grid per class showing who was present or absent at each session, with week-by-week navigation; each session also has a page listing who attended and who was absent, where an admin or the session's teacher records it once the session starts.
- **Assignments**: create, edit, and delete homework for a class, and switch between all, upcoming, and past-due assignments.
- **Settings**: add grade levels and staff roles.
- **Public landing pages** in ten languages, ready for search engines.
- **Secure staff access**: staff sign in with their Google account; access and edit rights come from each person's role.

**Still in progress:**

- Billing pages are placeholders.

There is no public demo or screenshots in the repository yet.

## Technical overview

| Area           | Technology                                                                                                                  |
| -------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Frontend       | Next.js 16 (App Router), React 19, TypeScript (strict), MUI 5, MUI X Data Grid and Date Pickers, react-big-calendar, Day.js |
| Backend        | Next.js Server Components for reads, Route Handlers for writes, zod validation                                              |
| Database       | PostgreSQL with Prisma ORM (schema and migrations in `prisma/`)                                                             |
| Authentication | NextAuth.js with Google OAuth and JWT sessions; roles assigned from environment allowlists                                  |
| Infrastructure | Dockerfile and Docker Compose (PostgreSQL 15 + app), GitHub Actions CI                                                      |
| Testing        | Vitest                                                                                                                      |

## Architecture

Pages are **Server Components** that load their data directly from a small service layer. Only interactive pieces (tables, forms, dialogs) run in the browser. When a user changes something, the browser calls a JSON **route handler**, then asks Next.js to re-render the page with fresh server data.

```mermaid
flowchart LR
  B["Browser"] --> M["Proxy: signed in? staff role?"]
  M --> P["Server Component page: checks access, loads data"]
  P --> S["Domain services (server-only)"]
  S --> DB[("PostgreSQL via Prisma")]
  P -- "props" --> C["Client components: grids, forms, dialogs"]
  C -- "POST / PUT / PATCH / DELETE" --> R["Route handlers: role check + zod validation"]
  R --> S
  C -. "router.refresh()" .-> P
```

- **Reads:** a page such as `/classes` calls `classService.getAll()` on the server and renders the list. The browser never fetches that data separately.
- **Writes:** the "New Class" dialog sends `POST /api/classes`. The handler authorizes the user, validates the body, calls `classService.create()`, and returns the created record or `{ error, details }`.
- **Filters** (session date range, assignment status, attendance week) live in the URL, so every view is linkable and survives a refresh.

## Engineering highlights

- **Layered authorization.** The proxy turns away anyone who isn't signed-in staff. Each page and each route handler checks the role again (`requirePageAccess`, `authorize`), so no single check is load-bearing. Roles come from `AUTH_ADMIN_EMAILS` / `AUTH_TEACHER_EMAILS` and are covered by tests.
- **Validation and consistent errors.** Every write is validated with zod. Errors map to the right HTTP status (400, 401, 403, 404, 409) with a `{ error, details }` body; database constraint violations become readable 409/404 responses. Unexpected errors return a generic 500 without leaking internals.
- **Server/client boundary.** Database code is marked `server-only`, so it can't end up in the browser bundle, and pages pass plain data down to small client components.
- **Types derived from queries.** Prisma `include`/`select` configs double as the source of domain types (`Prisma.ClassGetPayload<…>`), so the UI's types always match what the query returns. TypeScript runs in `strict` mode.
- **Date handling.** Date-only fields (birthdays, due dates) are stored as UTC midnight and formatted in UTC, and date pickers convert to `YYYY-MM-DD` without timezone shifts. Sessions are moments in time, and `SCHOOL_TIMEZONE` decides which day they are on. The tests run in the Asia/Taipei timezone, where a naive conversion would move dates back a day.
- **Reusable UI:**
  - `FormDialog` keeps its form state inside the dialog, so every opening starts fresh, and it blocks double submits.
  - `ConfirmDialog` handles destructive actions.
  - `LinkTabs` makes each tab a real URL.
  - Person tables share one column definition.
- **Accessibility.** Dialogs are labelled, icon-only buttons have names, tabs and contact details are real links, and there are no decorative "buttons" that do nothing.

## Project structure

```text
src/
  app/                 Routes (App Router)
    api/**/route.ts    JSON endpoints for create/update/delete
    persons/…          Students, parents, staff (list + detail layouts with tabs)
    classes/ sessions/ attendance/ assignments/ billing/ settings/ …
    layout.tsx         Root layout: providers + app shell
  modules/<domain>/    Feature code, one folder per domain
    *.service.ts       Server-only data access (Prisma)
    schema.ts          zod input validation
    types.ts           Query configs and domain types
    components/        Client UI for the domain
  components/          Shared UI (FormDialog, ConfirmDialog, DataGrid, layout, navigation)
  hooks/               Shared client hooks (API mutations, pending-action guard)
  lib/                 Auth, API error handling, validation and date helpers, Prisma client
  proxy.ts             Sign-in and role gate for pages and API
prisma/                Database schema and migrations
```

## Getting started

### Prerequisites

- Node.js 20.19+ (20.x), 22.12+ (22.x), or 24 or newer, and npm
- PostgreSQL (the included Docker Compose file can run PostgreSQL 15 for you)
- A Google OAuth client for sign-in ([Google Cloud Console](https://console.cloud.google.com/apis/credentials)) with the redirect URI `http://localhost:3000/api/auth/callback/google`

### Setup

```bash
npm install
cp .env.example .env
```

Fill in `.env` (both Next.js and the Prisma CLI read it):

| Variable                                   | Purpose                                                                          |
| ------------------------------------------ | -------------------------------------------------------------------------------- |
| `DATABASE_URL`                             | PostgreSQL connection string                                                     |
| `NEXTAUTH_URL`, `NEXTAUTH_SECRET`          | NextAuth base URL and signing secret (`openssl rand -base64 32`)                 |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth credentials                                                         |
| `AUTH_ADMIN_EMAILS`, `AUTH_TEACHER_EMAILS` | Comma-separated emails, or `@domain` entries, that get the admin or teacher role |
| `SCHOOL_TIMEZONE`                          | Decides which day a session is on (default `Asia/Taipei`); rebuild to change it  |

Teachers can record attendance only if their staff record has the email they sign in with.

Start a database (or point `DATABASE_URL` at an existing one), then apply the migrations:

```bash
docker compose up -d pg
npx prisma migrate deploy
```

### Run

```bash
npm run dev          # http://localhost:3000
```

### Test and verify

```bash
npm test             # Vitest unit tests
npm run typecheck    # TypeScript
npm run lint         # ESLint (next/core-web-vitals)
npm run build        # Production build (runs prisma generate first)
npm start            # Serve the production build
```

GitHub Actions runs the type check, lint, tests, and build on every push to `main` and on pull requests.

### Staging site

[`render.yaml`](render.yaml) describes a free staging site for a handful of testers: the app on [Render](https://render.com) and its database on [Neon](https://neon.com), both in Singapore. Use made-up people only, because the free plans have no real backups. To set it up:

1. **Neon:** create a project in the AWS Singapore region and copy its connection string with connection pooling turned off.
2. **Google:** in the [Cloud Console](https://console.cloud.google.com/apis/credentials), create an OAuth client of the type "Web application". The app asks only for a name and email, so Google lets anyone sign in. The lists in the next step decide who gets any further.
3. **Render:** choose New > Blueprint and select this repository. Enter the connection string, the Google client ID and secret, and the testers' emails: `AUTH_ADMIN_EMAILS` for yourself and other admins, `AUTH_TEACHER_EMAILS` for teachers. Anyone not listed is turned away. Don't add a payment card.
4. **Google again:** add `https://<your-site>.onrender.com/api/auth/callback/google` to the client's redirect URIs, with the address that Render shows.

Each change on `main` goes online after its checks pass and its migrations have run. For a minute the old version runs on the new database, so it can show errors during an update. If a migration fails, its changes are rolled back, and later updates wait until it is [marked as resolved](https://www.prisma.io/docs/orm/prisma-migrate/workflows/patching-and-hotfixing). The site sleeps after 15 minutes without visitors, and the next visit takes about a minute.

### Landing pages and search engines

The public landing page exists once per language: English at `/`, the others at addresses such as `/zh-TW` and `/ja`. The texts are in `src/modules/landing/content`, one file per language, and use the words that school owners there search for. They name only features that work, so update all of them when a planned feature is ready. To add a language, add its file and one entry in `languages.ts`; the addresses, sitemap and links between languages follow.

Two optional settings:

- `SITE_URL`: the public address, such as `https://example.com`. Search engines are asked to stay away until it is set, so leave it empty on the staging site.
- `CONTACT_EMAIL`: shows a "Request early access" button that writes to this address. Everyone can see it.

After setting `SITE_URL`, submit `<SITE_URL>/sitemap.xml` in Google Search Console and Bing Webmaster Tools, and in Naver Search Advisor for Korea. Bing matters in Japan and Taiwan.

### Agent review

Claude and Codex write pull requests; [CodeRabbit](https://docs.coderabbit.ai) and [Sourcery](https://docs.sourcery.ai), which write none of the code, review them. So no agent reviews its own work.

1. Open a pull request. If a reviewer doesn't start by itself, comment `@coderabbitai review` or `@sourcery-ai review`.
2. The agent that pushed waits for the reviews, fixes what they find and pushes again until they are clean. [`AGENTS.md`](AGENTS.md) tells it how, so this works on any machine. It also holds the review guidelines, and has the agent show you Sourcery's assessment when Sourcery still asks for a person after the fixes.
3. When CodeRabbit approves, [`merge-approved.yml`](.github/workflows/merge-approved.yml) runs CI again, waits for Sourcery and merges. When CodeRabbit can't review, a full review from Sourcery starts the same steps. At least one reviewer must have reviewed the whole pull request, up to its latest commit. If CodeRabbit is out of credit, that takes a full review from Sourcery, which `@sourcery-ai review` starts; its automatic check after a push isn't one. To prevent merging, leave the pull request as a draft.
4. When `main` changes, [`update-prs.yml`](.github/workflows/update-prs.yml) merges it into every open pull request that targets it from a branch in this repository, and runs CI, and the reviewers look at the result. A conflict has to be fixed by hand. CodeRabbit doesn't approve again after such an update, so its approval still counts if nothing but `main` was added since. That is checked by doing the merge again and comparing the files.

While neither reviewer has reviewed all of it, up to the latest commit, it waits: ask for a full review as in step 1. When `main` changes while CI runs, it tries again after step 4. An agent can also start it again with `gh workflow run merge-approved.yml --ref <branch>`, for example once the last thread is closed; every rule still applies. When it leaves the merge to a person, its check stays green and its run says why; a red check means that something really failed. A person has to merge when a reviewer's check failed, when Sourcery's latest assessment says it needs a human reviewer ([`SOURCERY.md`](SOURCERY.md) says when it should), when a review thread is still open, when the pull request changes `.github/` or the reviewers' instructions, when a reviewer wrote some of its commits, when CodeRabbit asked for changes on the commit it approved, or after approving, and didn't close those findings itself, when its target branch was changed, or when someone without access to the repository commented on it. The same goes if CodeRabbit's approval is withdrawn. Pull requests from forks are never merged automatically.

## Engineering decisions

- **Route handlers for writes instead of Server Actions.** Route handlers give the app an explicit HTTP API with real status codes, and keep authorization and validation in one obvious place per endpoint.
- **Roles from environment allowlists.** The schema has no user accounts table, and a small school has a handful of staff. Allowlists (including whole-domain entries) keep access control declarative and need no admin screen. A role change takes effect the next time the user's session refreshes, without a code change.
- **Feature folders over layer folders.** Everything about classes (queries, validation, types, UI) sits in `src/modules/classes`. Barrel files export only types and schemas, never server code, so client components can import from them safely.
- **Server-rendered data, client-side interactivity.** Most pages ship no data-fetching code at all. The trade-off is a server round trip after each change (`router.refresh()`), which is fine for an internal tool with modest data volumes.

## Future improvements

- **Billing:** tuition records and payments. The database tables exist; the UI is still a placeholder.
- **End-to-end tests** (for example Playwright) for the main create/edit flows, plus screenshots or a demo deployment.
