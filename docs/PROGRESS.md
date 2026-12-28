# StridePrep checkpoint
2026-12-28, start of project
- Source: uploaded Stride-100-Project(1).zip and original requirements preserved under source-backup; do not edit or publish raw backup.
- ZIP SHA-256 C8B6A10F13DAF0464DD25E3C615498140F52DBC4FDB2EF77A8E60C150307E7E6, ZIP CRC verified.
- Original verifier passed: 100 days, 212 DSA and 212 SQL tasks. CSV confirms 424 rows, 17 SQL extensions, no duplicated subject/question names. Difficulty distribution matches requirements: DSA 60 easy, 112 medium, 40 hard; SQL 118 easy, 54 medium, 40 hard.
- No new app yet. Next: audit embedded curriculum and features against CSV, design deterministic 90-day schedule and validate exact preservation; then establish React/TypeScript/Vite + Express/Prisma/PostgreSQL foundation.
- Free services only. Keep all new project files and dependencies on D. No public/private repository or deployment has been created yet.

## 2026-12-28 — Curriculum milestone
- Reconciled all 424 original rows and 17 extensions. See [audit and next steps](CURRICULUM.md).
- Generated curriculum/catalog.json, schedule.json and movement.json with node curriculum/index.mjs. Verified with node --test curriculum/index.test.mjs (five groups). Link checks are offline only.
- Next establish the TypeScript foundation and test versioned seed round-tripping. No app, dependency installation, remote repository, commit or deployment in this milestone.

## 2026-12-28 — Milestone 2 local foundation

Working tree based on 45862e3. Changes left uncommitted for parent review. No remote or deployment. Node 20.18.0 and npm 10.8.2 installed the pinned workspace dependencies with engine checks and lifecycle scripts disabled. React 19, Tailwind 3, Vite 6.4.3, Express 5 and Prisma 6.19.2. Pinning Vite at root resolved conflicting plugin types.

### Local startup in PowerShell

Use a dedicated shell. The helper scopes temp, profile and cache paths to D for this shell and clears inherited DATABASE_URL so the project uses its own ignored .env. Keep that file private. The existing cluster and credentials are already initialized. Skip the start command when status reports running.

    Set-Location D:\StridePrep
    . .\scripts\local.ps1
    $ctl = 'D:\TravelMarketplace\.editor\postgres\pgsql\bin\pg_ctl.exe'
    & $ctl -D "$PWD\.local\pg" status
    & $ctl -D "$PWD\.local\pg" -l "$PWD\.local\postgres.log" -w start

For a fresh dependency install run the following from the same shell. Existing workspace dependencies and generated client are ready. A new machine needs its own empty local strideprep_dev and random credentials in .env following .env.example before migration. Check the target before running migrations.

    npm.cmd ci --ignore-scripts --engine-strict
    npm.cmd run generate
    npm.cmd run migrate
    npm.cmd run seed

For normal development run the following. Stop dev with Ctrl+C in its terminal. To stop only this cluster use `& $ctl -D "$PWD\.local\pg" -m fast -w stop`.

    npm.cmd run typecheck
    npm.cmd run build
    npm.cmd test
    npm.cmd run dev

Open http://127.0.0.1:5173/ with the API proxied to 127.0.0.1 port 3001. GET /api/health reports process liveness. GET /api/catalog returns version, questions with ordered prerequisite IDs and days with ordered IDs. Optional ?day=1 through ?day=90 selects one day. Invalid or repeated parameters return 400. Catalog failures return a generic 503.

### Verified

- Bound a loopback probe on free port 55433 before initdb. Used portable binaries only, SCRAM authentication with randomly generated credentials and a new data directory. PostgreSQL confirmed strideprep_dev at 127.0.0.1 port 55433 under D:/StridePrep/.local/pg. Listener checked on IPv4 loopback only. No service installed or TravelMarketplace database accessed.
- Applied migration 202612280001_catalog. Seed inserts v1 atomically and compares existing v1 on reruns, failing on drift. Verified 424 questions, 166 ordered prerequisites, 90 ordered active days and 424 unique slot assignments. All fields round-tripped including the extensions.
- Both typechecks and builds passed. Five Node tests and three Vitest/Supertest tests passed, including all day queries, invalid input, sanitized failure and two seed reruns with database equality. Without DATABASE_URL the DB test skips. Public Node tests also passed in a copy without source-backup. Separate private audit passed. Full clean npm ci on another machine remains untested.
- Started both dev servers. Received HTTP 200 for landing HTML, TSX, CSS, health and catalog through Vite. Compared the proxied full response to both committed datasets.

### Pending

Browser visual and interaction checks for responsive layouts, theme persistence, filters, links and error recovery remain pending. Provider availability and current difficulty ratings remain unverified. The application currently uses the local cluster owner for development. Separate runtime privileges and production hardening remain future work. Auth and account data, scheduling changes, mocks, revision and additional subjects are deferred.

Independent browser verification: rendered local landing and 424-question catalog; DSA + Two Sum + Easy filter returned exactly one matching assignment. Corrected dark root background/text; reload retained dark theme, light switch worked, 390px mobile viewport had no horizontal overflow. Both typechecks, builds and all 8 tests rerun after fix. Full account-dependent browser acceptance remains pending.
