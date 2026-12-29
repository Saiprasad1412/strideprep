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

## 2026-12-28 — Milestone 3 local accounts

Based on 92d70b3. Uncommitted for parent review. No remote, deployment, OAuth or external email. Sai should review the complete interactive app locally before publication.

### Preview and startup

Open http://127.0.0.1:5173/register or /login. Use a synthetic address under example.invalid and a unique test passphrase. Account settings at /account save display name and study time zone (initially UTC). Theme stays device-local. /forgot explains disabled delivery and /reset accepts a code. No account fixtures remain.

Reuse existing servers on 5173 and 3001. When stopped, from D:\StridePrep dot-source scripts/local.ps1 and run npm.cmd run dev with the isolated cluster running. Use exactly 127.0.0.1 in the browser. Do not run generate with the API holding the Prisma DLL on Windows. Stop the project watcher first if regeneration is needed.

### Database and files

- prisma/schema.prisma and prisma/migrations/202612280002_accounts/migration.sql add User, Preferences, Session and ResetToken. Reviewed before deploy. Only new tables, indexes and cascading account foreign keys. Original applied migration unchanged. Both applied, none pending. No reset or restore required. Preserve the cluster and ignored credentials. Before any future destructive change, back up the local database and validate a separate restore with explicit authorization.
- scripts/local.ps1, scripts/runtime.mjs, package.json and .env.example separate credentials. Only 127.0.0.1:55433/strideprep_dev under D:/StridePrep/.local/pg. Already configured here. Root .env uses strideprep_runtime. Ignored .local/owner.env supplies DATABASE_URL for npm.cmd run migrate and npm.cmd run seed, seed regression and synthetic fixture cleanup. Never copy owner credentials into the web or API environment.
- Fresh isolated local setup only, after creating the database and private owner file, run generate, migrate, seed, then node scripts/runtime.mjs once. Requires the dedicated local cluster administrator. It checks the data directory, creates a random SCRAM login, restricts public creation/temp privileges here, writes ignored .local/runtime.env and replaces .env. Never rerun on the existing cluster or use on a shared server. Catalog SELECT only, user/preference read and insert with column-specific updates, session/reset read, insert and delete. Authorization between accounts is enforced by the API.
- api/app.ts, auth.ts, data.ts and server.ts implement the API and local runtime guard. api/auth.test.ts and catalog.test.ts verify behavior. web/main.tsx, AccountPages.tsx, style.css and vite.config.ts implement navigation, forms and restricted Vite filesystem access. Keep component filenames distinct from browser routes.

### API and limitations

GET /api/auth/session returns user or null and recovery availability. POST JSON under /api/auth/ requires the configured exact Origin. register takes name, email and password. login takes email and password. profile takes name and timeZone. password takes currentPassword and password. logout and revoke take empty objects for current and all devices respectively. forgot takes email. reset takes token and password. Password changes and resets invalidate all sessions and reset codes. Session identity determines the account.

Salted scrypt uses N=131072, r=8, p=1. Only SHA-256 digests of opaque random tokens are persisted. Sessions expire after seven days, reset codes after 15 minutes. Cookies are HttpOnly and SameSite=Lax with Secure and host prefix in production. Production requires HTTPS APP_ORIGIN. Delivery is injected only in tests. No provider or real email verification. Local per-process IP limits allow 60 writes per ten minutes and 10 per sensitive operation. Shared limits, expiry housekeeping, provider integration and production hosting remain future work.

### Verification

- npm.cmd run typecheck and npm.cmd run build passed for API and web. Vite transformed 1701 modules. npm.cmd test passed 5 Node and 6 Vitest/Supertest tests, zero skipped. Concurrent reset returned one 200 and one 400. Verified runtime restrictions, isolation, invalid input, origin, throttle, expiry and revocation.
- Prisma generation, migration status and owner seed passed. Two seed reruns plus exact proxied catalog equality with catalog.json and schedule.json confirmed all 424 questions and 90 ordered days.
- Headless Chrome at 390px verified registration, account, no horizontal overflow on both, saved time zone, theme toggle and persistence, logout, login, persisted preference and global sign-out. Fixed Vite /account module collision. All six page URLs returned HTML 200. Synthetic users cleaned up, zero remaining. Full desktop and tablet visual acceptance pending.

### Next bounded milestone 4

Implement authenticated flexible challenge dates and skip/reschedule only. Use the account time zone, 90 active days, immediate/future start, pause/resume, planned breaks, confirmed restart and projected finish. Preview and confirm changes, preserve completed tasks, carry unfinished work in order, support consecutive and partial skips and undo. Test timezone boundaries, user isolation, Sunday mock alignment, hard caps and exact task preservation. Keep dashboards, full mock content, revision and publication separate.

## 2026-12-28 — Milestone 4 personal challenge

Based on 8dc3cbc. Uncommitted for parent review. No publication or deployment. Use the existing servers and restricted runtime setup above. Registration opens /onboarding and login opens /dashboard. /my-day shows the earliest unfinished work, including overdue work. /calendar provides a month selector, day selection, history of current gaps and local Sunday reservations. Account controls the study time zone. The dashboard computes solved totals, remaining questions, projected finish and DSA/SQL counts. Notes, bookmarks and richer statuses are deferred.

### Schedule contract

- The unit counted toward 90 is a numbered template day. Each has one current study date. A partial skip keeps the completed IDs, their original assigned civil dates and actual completion instants inside that same numbered day. Only its unfinished tasks use the new date. The historical fragment does not count as another active day. Actual work can therefore span more than 90 distinct dates. The following days shift together. No merging, reordering or substitutions. The unchanged v1 template limits scheduled work to five questions and one Hard per date.
- Start today or within 730 days. Use Gregorian YYYY-MM-DD labels in the account zone. Changing zones changes the meaning of today and timestamp display, leaving assigned labels intact. The first unblocked date on or after start gets day 1. Finish is the scheduled date of day 90. Each full skip normally extends by one day. Inclusive breaks can span up to 366 days and the schedule is limited to ten years. Overlapping exclusions count once. Sunday markers from start through finish reserve dates only, with no mock content, grading or extra core tasks.
- Only the earliest unfinished, due day accepts solves. Missed work stays pending until solved or explicitly moved. Pause blocks solves and projects a resume tomorrow. Resume excludes the pause interval up to yesterday, starting no earlier than the first unfinished slot. Same-day resume adds no gap. Undo removes the latest skip when active and no solve is assigned after that skip. Subsequent solves on the moved date lock it. Restart requires typing RESTART and confirming a preview. Previous runs remain stored, without a history browser yet.

### Storage and API

Applied 202612280003_challenge to isolated strideprep_dev on 55433. The runtime role has SELECT and INSERT on ChallengeRevision and Completion. Each edit appends an action and schedule snapshot. Completion has a unique account/run/question key and foreign keys to the run and catalog. No reset. Prisma client regenerated during a brief API watcher pause, server source restored and health verified.

GET /api/auth/challenge returns the schedule or null, revision, progressToken, today and timeZone. POST JSON below that path with same-origin session cookies and exact Origin. /preview takes revision and action, /confirm repeats both with the preview token. Actions use type start or restart with date, restart also requires confirmation, skip with date and optional reason up to 200 characters, break with date and end, pause, resume or undo. /complete takes revision, token from progressToken and action with type complete and id. Transactions lock the authenticated user and recheck session validity. Signed tokens bind account, revision, zone and local day, plus the exact preview action for confirmation. Reload after 409 or API restart. Signing keys are process-local. The existing shared auth write rate limit applies.

### Checks and remaining work

npm.cmd test passed 5 Node and 9 Vitest tests, zero skipped. Domain checks include leap day, DST, five consecutive skips, all 424 solves, partial skips, breaks, pause, undo, Sundays, ordering and workload. PostgreSQL Supertest coverage shares the two synthetic example.invalid accounts and exact teardown in auth.test.ts. Includes concurrent start and progress, stale skip/restart/undo, token tampering, isolation, future start, partial skip history and restart. Both workspace typechecks and production builds passed. Existing Vite returned HTML 200 for the four study pages and account, JS 200 for StudyPages.tsx and 401 for anonymous challenge access.

No supported Playwright installation found in this workspace. Actual browser interaction, responsive layout and theme QA remain pending for parent review. Next milestone covers dedicated practice, expanded dashboard and revision, followed by mocks and core subjects. Wait for Sai's complete preview before GitHub or deployment.

Independent browser QA: synthetic registration/onboarding, start preview and confirmation, mark one question solved, partial skip preview (27 Mar to 28 Mar 2027), confirmation preserved 1/424 and moved four remaining tasks, undo restored 27 Mar without losing the completion. Calendar and 390px layout rendered without horizontal overflow. Logged out and removed only the exact synthetic QA account. All 14 tests and typechecks rerun. Sunday markers remain reservations only.

## 2026-12-28 — Milestone 5 practice and Smart Revision

Based on 604a70a. Uncommitted for parent verification. Reuse the local servers above. The API watcher briefly paused for a locked Prisma DLL. Restored api/server.ts byte for byte and verified health. No publication, external delivery or deployment.

### Local walkthrough

- Sign in at http://127.0.0.1:5173/login. Dashboard and My Day link to /dsa, /sql and /smart-revision and show a database count of due reviews. Practice navigation also connects /bookmarks, /mistake-notebook and /flashcards.
- Filter by Due in My Day. Record a status and confidence from 1 to 5. Save details separately to bookmark or edit private notes and mistakes without adding an attempt. Clear mistake text to remove the notebook entry. Original URLs and SQL extensions come from the unchanged catalog.
- Solved on an eligible task writes the same account/run/question completion as My Day. My Day solves also record practice. All other attempts stay personal, including future work, paused runs and repeated solves. Practice persists through restarts. Changing status never undoes a challenge completion.
- First solve schedules step one. Existing due dates survive further solves. Needs Revision and new user-authored concept cards enter today's queue. Reviews use local calendar labels. Again resets to tomorrow, Hard backs up one step with a floor at step one, Good advances one and Easy advances two. Default steps are 1, 3, 7, 14 and 30 days. Choose five increasing values from 1 to 365. The default daily cap is 10, adjustable from 1 to 50. Overdue work remains visible oldest first. The seven-day outlook counts existing due dates. Weak topics count questions with a latest entry in the last 30 local days of Again, Hard, Needs Revision or confidence at most 2.

### Storage and verification

Applied only 202612280004_practice to isolated 127.0.0.1:55433/strideprep_dev. ReviewSettings, PracticeItem and append-only PracticeEvent use account keys and cascade on fixture deletion. Migration imports previous challenge solves. Runtime has SELECT and INSERT plus column-specific UPDATE only on settings and items. No submitted code execution, grading or external content imports.

GET /api/auth/challenge/practice returns account items, history, queue inputs, eligibility, token and practice revision. POST the token, revision and a strict action of type details, attempt, card, review or settings. Existing Origin, JSON, rate limits, session recheck and account row lock apply. Stale or duplicate writes return 409. Reload after conflicts. The practice view currently loads full personal history and displays lists in batches of 15. Consider server pagination for long histories.

Both typechecks and production builds passed. npm.cmd test passed five Node and ten Vitest tests with no skips. Extended the existing two example.invalid session fixtures with exact teardown. Covered concurrent attempts and reviews, isolation, CSRF, settings, flashcard edits, PostgreSQL history, calendar identity, Kolkata midnight, DST arithmetic, overdue retention and exact catalog/template equality. HTTP smoke checks returned 200 for six routes and 401 for anonymous practice. Parent browser checks remain pending for interactive flows, layouts and both themes.

### Next milestone 6

Build Core Fundamentals for OOP, DBMS, OS, networks and Git, communication exercises and HR preparation with personal progress. Implement the Sunday mock interview system with at least 14 original sets across six modes, timers, autosave, navigation, retakes, history, objective grading, transparent subjective rubrics, explanations and weak-area review tasks. Extend dashboard analytics with streaks, heatmap, weekly trends, workload, difficulty, topic, core and mock breakdowns from persisted events. Keep the immutable question schedule and verify account isolation. Complete local preview and obtain approval before GitHub or deployment.

Independent browser QA: synthetic account started challenge, filtered DSA, saved a private note/mistake/bookmark, verified persistence in Bookmarks, marked Needs Revision with confidence 2, saw 1 due/reviewed Good and next due tomorrow, made an original concept flashcard that entered today's due queue. Dark mobile Smart Revision 390px rendered without overflow. Logged out and removed exact QA account. All 15 tests and typechecks rerun.

## 2026-12-28 — Milestone 6, Core Fundamentals and Mock Interviews

Continued the interrupted local implementation. Reviewed for local milestone checkpoint. No push or deployment. Follow the local startup instructions above with scripts/local.ps1. The isolated PostgreSQL database on 127.0.0.1 port 55433 reported all five migrations current. The SHA-256 of 202612280005_interviews matched the stored migration checksum exactly. No schema deployment, reset or credential rotation. Kept the interview grants and included the existing practice privileges in fresh runtime setup. Do not rerun runtime setup on this cluster.

### Walkthrough

- Start at http://127.0.0.1:5173/register or /login. Dashboard and My Day show persisted lesson and interview summaries. /core-fundamentals covers 112 lessons in seven subjects with topic filters, exercises, resources and one-way completion. On scheduled study dates the app suggests one core and one communication or HR lesson. Lessons and interviews are account-wide across challenge restarts.
- /mock-interviews offers 14 original v1 sets across Technical, Coding, SQL, Core Subjects, HR and Full Placement. Filter by topic or mode. Calendar links to actual Sunday reservations in chronological order, cycling back to set one after 14. These are optional suggestions including during breaks. Attempts belong to a set and can be taken any day. No change to the 424-question schedule.
- One open attempt per account. Wait for Saved before leaving. Autosave follows an 800 ms pause with a four-second bound during continuous editing while connected. The server ignores late answers and finalizes expired work on the next interview request, using the deadline as submission time. A closed browser needs no running timer. Offline drafts can be lost. Reload after conflicting edits or an API restart.
- /mock-results lists history. Open a scorecard to compare the previous same-set score, read explanations and follow-ups, assess written responses and retake. Objective checks use accepted normalized text, exact options or integral numeric answers. Code and queries are text only. Written ratings are final and separate from objective scores. Unanswered written responses allow only Again. Objective misses and Again or Partial create Smart Revision cards. Repeat weakness brings future cards forward. The current card outcome and due date can change independently of the original result.

### API and checks

GET /api/auth/challenge/interviews returns account state. POST JSON with the returned token and an action. Use lesson with lesson ID, start with key and request UUID, save with attempt id, revision, index and response, submit with id and revision, result with id, or rate with id, index and rating. Existing session, Origin and user row locking apply. Interview writes have a separate local IP limit of 900 per ten minutes for autosave. Preserve v1 bank order, keys, questions and grading rules for historical attempts. Introduce new versions for content changes. Full personal history and lesson data currently travel with saves. Pagination and smaller responses remain future work.

- npm.cmd run typecheck and npm.cmd run build passed for API and web. npm.cmd test passed five Node and twelve Vitest tests, zero skipped. The shared PostgreSQL account fixture runs interviewChecks including foreign account requests, concurrent starts and submissions, duplicate and stale saves, deadline boundary, immutable results and ratings, review scheduling, lesson isolation and Sunday mapping. Bank tests cover all sets.
- Headless Chrome through Vite at 5173 passed registration, onboarding, lesson completion, coding attempt, autosave across reload, submission, Partial rating, Smart Revision Good, reopening history with the review outcome and a blank retake. Checked mobile width 390, theme toggle and desktop history at 1280. Removed the exact synthetic account. Browser coverage sampled one mode. Broader browser coverage and the full analytics dashboard including streaks, heatmap and weekly trends remain pending.

## 2026-12-28 — Milestone 7, personal dashboard and analytics

Based on 42b9e7c. Reviewed for local milestone checkpoint. No migrations, external integrations, push or deployment. Used scripts/local.ps1 and npm on D to pin Recharts 3.7.0 and react-is 19.2.4. Reuse the existing isolated PostgreSQL cluster at 127.0.0.1 port 55433 and the local Vite/API startup above.

- Sign in at http://127.0.0.1:5173/dashboard. Open tasks jumps to today's assignment. Earlier unfinished days retain priority for completion. Calendar, My Day, preview and confirmation use the existing scheduling engine. /analytics adds a seven-date workload breakdown, 84-day heatmap with date selector, seven lesson subjects, revision outlook, mock results and topic evidence.
- GET /api/auth/challenge/analytics uses the existing authenticated transaction and session owner. Challenge confirmation and completion also return refreshed metrics. Coverage uses the current run and catalog, including each task's own assigned date after partial skips. A completed day requires every task. Minutes are estimates. The revision outlook uses outstanding due dates through six days ahead, separate from actual reviews over the last seven dates.
- Account activity counts practice attempts including challenge solves, reviews, lesson completions and finalized mock submissions once each across runs. Rebucket timestamps in the current account time zone. Count consecutive dates through today or yesterday. Compare 14 daily totals or 12 consecutive seven-day windows ending today. The chart loads separately and has equivalent text counts.
- Topic counts use the latest attempt or review per catalog question. Good, Easy and Solved with confidence at least four indicate strength. Again, Hard, Needs Revision or confidence at most two indicate focus. Neutral evidence contributes to neither. Objective totals include retakes and stay separate from written self-ratings. Expired mocks appear after existing interview finalization. Analytics currently scans personal history on each report and challenge write. Consider incremental aggregation for long histories.
- API and web typechecks and builds passed. Five Node tests and fourteen Vitest tests passed with no skips. Added local midnight, empty history, streak, repeated evidence, authenticated two-account isolation, actual persisted activity, lesson and mock assertions. Headless Chrome through Vite registered a unique example.invalid account, confirmed onboarding, checked empty state, solved one question and verified 1 / 424 and 1 / 5 assigned, rendered Recharts and used Space to switch intervals. Checked theme toggle and horizontal fit at 390 and 1280 pixels. Cleanup matched only the generated email and removed one account per registered run. Browser coverage sampled one day and two viewport widths.

## 2026-12-28 — Milestone 8, local routes and Chrome QA

Based on a77b855. Reviewed for local milestone checkpoint. Read [route and feature audit](ROUTES.md) for all 21 destinations plus 404, supporting routes, test boundaries and the Stride-100 import decision. No import, migration, reset, email, external publication or deployment. No curriculum changes.

- Added /profile, /settings, /about, /privacy and a dedicated missing-page view with HTTP 404 on unknown HTML page requests through local Vite. Retained /account. One navigation directory now covers the study sections, with contextual shortcuts, mobile layout, keyboard dismissal, skip link, focus cues, route titles and theme selection. Theme is browser-local. Name and study zone persist on the account.
- Reuse the existing cluster at 127.0.0.1 port 55433, strideprep_dev. Follow the local shell setup above. For manual preview run npm.cmd run dev and visit http://127.0.0.1:5173/. For automated browser QA leave 3001 and 5173 free. The test runner starts and stops its own API and Vite processes.

    Set-Location D:\StridePrep
    . .\scripts\local.ps1
    npm.cmd run typecheck
    npm.cmd test
    npm.cmd run build
    npm.cmd run e2e

- Passed typecheck including Playwright, five Node curriculum tests and fourteen Vitest tests with zero skips, both builds and one installed-Chrome Playwright journey. Playwright 1.56.1 uses the installed Google Chrome executable, with profiles and caches on D. No browser installation needed. Test cleanup uses the guarded local owner connection for the exact two generated example.invalid addresses and checks zero remain. Runtime app privileges unchanged.
- Chrome entered through landing, registered, confirmed today's plan, solved a calendar question, previewed and cancelled a partial skip, saved profile settings and a bookmarked DSA note, reloaded a saved Coding response, submitted, and saw 1 / 424 with analytics. Checked logout, anonymous access, second-account bookmark isolation and denial of the first scorecard, login and recovery from an aborted session fetch. Checked route headings, 404 status, mobile fit, dark persistence, Escape focus and device theme reset. Reviewed ignored .tmp/analytics.png and .tmp/menu.png at 1280 and 390. Browser coverage is sampled. See ROUTES.md for remaining work.

## 2026-12-28 — Milestone 9, release readiness

README, architecture and database diagrams, API reference, setup and production runbook added. Explicit production DB, HTTPS origin and port validation; secure cookies and isolated local checks retained. Typecheck, build, 5 curriculum tests, 15 Vitest tests and Chrome Playwright journey passed. No hosted service configured at this checkpoint. Local preview runs at http://127.0.0.1:5173/.

## 2026-12-29 - Learner usability revision

Render/Neon deployment paused at Sai's request; keep the uncommitted hosting adapter separate. Today and My Day share a single daily view, Practice is DSA/SQL only, Revision and Progress are grouped, mobile navigation is compact, dark theme uses charcoal and teal. Core Fundamentals and Mock Interviews removed from normal navigation and promotions; old records/API and legacy URLs remain intact. Sundays show saved mistakes, weak topics, due review and pending work without silently changing existing assignment dates. Catalog remains 424 questions. Typecheck/build passed; 5 curriculum + 15 API tests passed with no skips; actual local PostgreSQL two-account Chromium E2E passed; simulated browser viewport checks at 320/390/1024/1280 passed. No deployment. Next: user reviews local preview, then adjust usability feedback; do not deploy until renewed approval.

## 2026-12-29 - Hosted release candidate
User approved deployment after the usability changes. Dedicated existing free Singapore Neon project verified; five migrations applied, curriculum v1 seeded (424 questions, 90 days, zero users), restricted runtime role checked (no catalog writes, no schema creation or elevated flags). Cloud owner and runtime credentials remain in protected ignored D-drive files; local .env and local progress unchanged. Production single-origin adapter now uses canonical RENDER_EXTERNAL_URL fallback and requires strict TLS certificate verification. Typecheck, production build, routing smoke, five curriculum plus fifteen API tests and the local two-account Playwright study journey passed. Pending live Render smoke test. No paid services.

## 2026-12-29 - Hosted StridePrep live

Render free Node service deployed commit 1410893 in Singapore at https://strideprep.onrender.com/ with separate Neon database. Actual public API verified 424 questions and 90 days; rejected foreign-origin writes. Actual Chromium journey registered two fictional accounts, verified secure HttpOnly SameSite cookies, confirmed a study plan, solved a question, persisted a bookmark and notes, checked analytics and mobile dark theme, confirmed second-account isolation and sign-out/sign-in persistence. Both test accounts deleted afterward. No user progress imported, no paid services. Adjusted privacy and password-recovery copy from the old local-preview wording for the hosted instance. Email recovery and self-service data deletion are not configured.

## 2026-12-29 - Guest catalog and flexible onboarding
Public landing now explains the product without fetching questions. Catalog returns 401 to guests and 403 to signed-in users who have not confirmed a plan; personalized question IDs and saved revision details are scoped to the account. Four supported choices: 30 days (120 focused questions), 60 (240), 90 recommended (424, original sequence), 100 (424 spread over more days). Existing plans default to their original 90 days; no schema or cloud data changes. Preview shows actual count and finish date, confirms the plan and routes to Today. All 21 automated tests, TypeScript, production build, routing smoke and two-account Chrome journey (including a 30-day plan) passed locally.
