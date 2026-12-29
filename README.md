# StridePrep

StridePrep creates a personalized DSA and SQL interview preparation plan: 30 days (120 focused questions), 60 days (240), 90 days (recommended; 424), or 100 days (424 at a gentler pace). The complete question list and practice links are available only after signing in and confirming a plan. Choose a start date and time zone, preview the effect of skipping a day, then confirm the revised calendar. Mark questions solved, revisit mistakes with spaced reviews and track DSA and SQL progress.

**Release status** · Hosted on [StridePrep](https://strideprep.onrender.com/) with a dedicated Neon PostgreSQL database. Free hosting may take a little time to wake after inactivity.

![Synthetic day-one analytics showing one solved question and one review due](docs/analytics.png)

## How it works

The React 19 client uses TypeScript, Vite, Tailwind and Recharts. Express 5 validates requests with Zod and persists account data through Prisma 6. A versioned curriculum keeps the question order reproducible across accounts.

```mermaid
flowchart LR
  Browser --> Edge[Single HTTPS origin]
  Edge -->|Pages and assets| Web[React static build]
  Edge -->|/api/*| API[Express API]
  API -->|Prisma runtime role| DB[(PostgreSQL)]
  Files[Versioned curriculum] --> API
  Files --> Seed[One-off seed job]
  Seed --> DB
```

### Data model

```mermaid
erDiagram
  Curriculum ||--o{ Question : contains
  Curriculum ||--o{ ActiveDay : schedules
  ActiveDay ||--o{ Slot : orders
  Question ||--o{ Slot : occupies
  Question ||--o{ Prerequisite : depends
  Question ||--o{ Prerequisite : unlocks
  User ||--o| Preferences : sets
  User ||--o{ Session : opens
  User ||--o{ ResetToken : requests
  User ||--o{ ChallengeRevision : plans
  ChallengeRevision ||--o{ Completion : records
  Question ||--o{ Completion : credits
  User ||--o| ReviewSettings : configures
  User ||--o{ PracticeItem : saves
  Question |o--o{ PracticeItem : informs
  PracticeItem ||--o{ PracticeEvent : logs
  User ||--o{ LessonDone : completes
  User ||--o{ MockAttempt : starts
  MockAttempt ||--o{ MockAnswer : stores
  MockAttempt ||--o| MockResult : yields
  MockResult ||--o{ MockRating : includes
```

See the [Prisma schema](prisma/schema.prisma) for composite keys and constraints, [route guide](docs/ROUTES.md) for feature coverage and [curriculum notes](docs/CURRICULUM.md) for snapshot checks. The committed catalog and schedule are sufficient for setup. Private audit inputs are excluded.

## Local setup

Use Windows PowerShell, Node.js 22 LTS with npm, and PostgreSQL with its command-line tools on PATH. The local guard expects D:\StridePrep. In each fresh shell run the first two lines below. The helper isolates caches and clears inherited database and environment mode settings.

```powershell
Set-Location D:\StridePrep
. .\scripts\local.ps1
npm.cmd ci
npm.cmd run generate
```

For a **fresh cluster only**, choose a unique owner password at the prompt. Keep the cluster private and bound to loopback.

```powershell
initdb -D .local/pg -U postgres -A scram-sha-256 -W -E UTF8
pg_ctl -D .local/pg -l .tmp/postgres.log -o "-h 127.0.0.1 -p 55433" start
createdb -h 127.0.0.1 -p 55433 -U postgres strideprep_dev
```

Create a private UTF-8 file at `.local/owner.env` with one line, replacing the placeholder with the URL-encoded password.

```dotenv
DATABASE_URL=postgresql://postgres:REPLACE_ME@127.0.0.1:55433/strideprep_dev
```

```powershell
npm.cmd run migrate
npm.cmd run seed
node scripts/runtime.mjs
npm.cmd run dev
```

Run runtime.mjs once on a fresh install. It verifies the cluster, creates the restricted login and writes the runtime .env. Keep all credentials outside Git. For subsequent starts, start the existing cluster if stopped using the pg_ctl line above and run npm.cmd run dev. Open [StridePrep locally](http://127.0.0.1:5173). Vite proxies /api to loopback port 3001.

## Verification

With the isolated database running and both app ports free, run the following from the initialized shell.

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run e2e
```

Check for skipped database tests. Full integration coverage needs both local roles. Playwright starts both servers and uses installed Chrome by default. For a D-drive browser, set `$env:PLAYWRIGHT_BROWSERS_PATH="$PWD\.local\browsers"` and run `npx.cmd playwright install chromium --only-shell` once before running e2e. The journey exercises two synthetic accounts, calendar changes, saved practice, Sunday revision, legacy URLs, analytics, isolation and mobile navigation. Never run this suite against hosted data.

## HTTP API

Use relative URLs. Send JSON with Content-Type application/json on POST. Browser requests must originate from the configured site. Keep the session cookie in the browser. For example, GET /api/catalog?day=1 returns the first day and its questions in slot order after sign-in and plan confirmation.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /api/health | Process liveness only |
| GET | /api/catalog | Authenticated confirmed plan questions (plus saved review questions) or one day within the selected duration; guests 401, no plan 403 |
| GET | /api/auth/session | Current user or null and recovery availability |
| POST | /api/auth/{register,login,logout} | Create account or manage session |
| POST | /api/auth/{profile,password,forgot,reset} | Account updates and recovery |
| GET | /api/auth/challenge | Current plan and revision |
| POST | /api/auth/challenge/{preview,confirm,complete} | Preview and commit changes or record completion |
| GET, POST | /api/auth/challenge/practice | Read or update practice, bookmarks, notes and reviews |
| GET, POST | /api/auth/challenge/interviews | Legacy Core and Mock records and actions |
| GET | /api/auth/challenge/analytics | Account progress and activity |

Challenge routes require sign-in. Send the current revision and action for calendar writes. Return the preview token with the same revision and action on confirmation. Refresh stale state before retrying. See [calendar actions](api/calendar.ts), [account fields](api/auth.ts), [practice](api/practice.ts) and [interview commands](api/interviews.ts) for exact payloads. Handle invalid input (400), expired sessions (401), rejected origins (403), conflicts (409), throttling (429) and temporary failures (503).

## Production runbook

Use a dedicated hosted PostgreSQL database, one API process and a single public HTTPS origin.

| Variable | Production value |
| --- | --- |
| NODE_ENV | production for the API and seed job |
| DATABASE_URL | Secret PostgreSQL URI with encoded credentials, explicit database and sslmode=require. Use strideprep_runtime for the API |
| APP_ORIGIN | Exact public origin such as https://prep.example.org without a path or trailing slash |
| PORT | API listener port from 1 through 65535 |

1. Use one Free Render Node web service at the repository root and a separate dedicated free hosted PostgreSQL database. Stop if either free quota is exhausted or payment is required. Set the build command to `npm ci --include=dev && npm run generate && npm run build` and the start command to `npm start`. Keep routes.json, curriculum, api/dist, web/dist and runtime dependencies together. Express exposes only web/dist as static content. Never expose environment files or put secrets in Vite variables.
2. Back up the target and verify the database identity and provider TLS certificate settings. In a separate release job inject the migration owner URL and run `npx --no-install prisma migrate deploy`. With a separate catalog reader/writer or the release owner, run `node api/dist/seed.js` in production mode. This verifies the immutable v1 snapshot and inserts it only when absent. Stop on mismatch. The npm migrate and seed shortcuts are local only.
3. Provision strideprep_runtime separately. Adapt the explicit GRANT statements in [runtime.mjs](scripts/runtime.mjs) to the hosted database. Deny ownership, schema creation, elevated roles and catalog writes. Restrict updates to the listed columns and deletes to sessions and reset tokens. Check public grants after migrations. Keep owner credentials out of the running service.
4. Set NODE_ENV=production and the runtime DATABASE_URL with sslmode=require&sslaccept=strict. APP_ORIGIN uses the exact canonical Render HTTPS origin from RENDER_EXTERNAL_URL if not explicitly set. Use Render’s PORT and /api/health health check. Start with `npm start`. Restrict the listener to trusted ingress. Forward /api and /api/* unchanged before SPA fallback, preserving Origin, Cookie and Set-Cookie. Disable API caching. Serve known client routes with index.html and return 404 for unknown pages. Terminate HTTPS at ingress. Production uses a host-only __Host-stride cookie with Secure, HttpOnly, SameSite=Lax and Path=/.
5. Before launch, verify HTTPS, cookie flags, foreign-origin rejection, catalog reads, registration, logout, persistence after restart, skip confirmation, review scheduling and account isolation with synthetic data. Check backup recovery, resource limits and proxy throttling. The API uses process-local counters and preview keys. Shared proxy IPs can pool limits and restarts invalidate previews. Review trusted proxy configuration before scaling.

Password recovery needs an optional delivery adapter. No email provider is configured. Legacy progress import is unavailable. Hosted curriculum, two-account registration, secure sessions, practice persistence, analytics, mobile theme and isolation have been smoke tested with synthetic accounts. Password recovery remains disabled.
