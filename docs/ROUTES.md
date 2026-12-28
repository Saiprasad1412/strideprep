# Local coverage at milestone 8

Section 13 of REQUIREMENTS lists 21 destinations plus a not-found page. See web/routes.ts for names, main.tsx for dispatch and Navigation.tsx for the shared directory. Every row below has a browser entry check in e2e/journey.spec.ts. Opening a page verifies less than exercising every control.

| Page | URL | Implementation and scope |
| --- | --- | --- |
| Landing | / | main, catalog search, subject, level, day and external links. Registration entry tested |
| Login | /login | AccountPages, cookie session and dashboard redirect |
| Register | /register | AccountPages, validated name, email and password |
| Onboarding | /onboarding | StudyPages, first start date, preview and confirmation |
| Dashboard | /dashboard | StudyPages and Insights, current work, streaks, workload and interview summary |
| My Day | /my-day | StudyPages, earliest unfinished work, due review link and solves |
| DSA Practice | /dsa | PracticePages, filters, status, confidence, attempts, notes, mistakes and bookmarks |
| SQL Practice | /sql | Same controls with SQL extensions |
| Core Fundamentals | /core-fundamentals | InterviewPages, 112 lessons including communication and HR |
| Mock Interviews | /mock-interviews | InterviewPages, 14 sets across six modes, Sunday suggestions, timer, autosave and navigation |
| Results | /mock-results?id=… | InterviewPages, history without id, scorecards, comparisons, explanations, follow-ups, self-ratings and retakes |
| Smart Revision | /smart-revision | PracticePages, due queue, weekly outlook, intervals, daily limit and four ratings |
| Flashcards | /flashcards | PracticePages, personal recall cards and mock remediation |
| Mistake Notebook | /mistake-notebook | PracticePages, saved mistakes |
| Bookmarks | /bookmarks | PracticePages, saved questions and notes |
| Calendar | /calendar | StudyPages, dates, breaks, skip preview, undo, pause, resume, finish and confirmed restart |
| Progress Analytics | /analytics | Insights, activity map, trends, difficulty, subjects, strengths, reviews and mocks |
| Profile | /profile | AccountPages, email, editable name and study time zone |
| Settings | /settings | AccountPages, password, sign-out controls, device/light/dark selection and links to profile and review settings |
| About | /about | Navigation, plan and scoring overview |
| Privacy Policy | /privacy | Navigation, local storage, retention and external sites |
| 404 | e.g. /missing | Navigation recovery links and Vite HTML GET status 404 for unknown pages. API requests stay separate |

AccountPages also retains /account (combined controls), /forgot and /reset. Local email is disabled. Reset tokens are exercised with the test callback only. Google sign-in is optional and absent. The static build needs a host that serves the shell with matching status codes and routes /api to Express.

## Feature audit and limits

- Sections 1–4 and 6–7 use the isolated workspace, curriculum snapshots and calendar engine. See CURRICULUM.md and the milestone 4 limitations. No plan edits. The offline suite checks ordered coverage, difficulty limits and extensions. Live target availability and third-party labels remain unverified.
- Sections 5 and 14–15 use api/auth, challenge, practice, interviews and analytics with Prisma migrations, session ownership and validation. Existing API tests exercise conflicts, cross-account requests and persistence. Catalog and lesson metadata also use versioned files and code. This is a local implementation with no production security review.
- Sections 8–11 use persisted activity and deterministic checks. Written code and SQL remain text for rubric review. External practice links replace any need to copy third-party solutions. No general code runner, AI grader or licensed solution library. Lesson and interview records span restarts. No archive browser.
- Sections 12, 16 and 17 have shared navigation, focus styles, status messages, theme controls, batched lists and lazy analytics. Full histories can still be expensive. Chrome QA samples two viewport sizes and one mock mode. Screen readers, other engines, multiple physical devices and production network conditions remain unverified.
- Sections 18–20 still require portfolio packaging, diagrams, public API and deployment documentation, hosting and production verification. No external publication in this milestone.

## Stride-100 compatibility decision

No import or upload endpoint. The original index.html exports 100-days-backup.json as an array of day records. Its validator accepts 90 or 100 rows with a note and seven boolean checks per row. It can discard work keys, clear flags, pad days and normalize older versions. Flags such as sql212 and roadmapV3 describe formats. They do not establish which individual scheduled questions were solved. A day note may cover multiple problems and subjects. The new schedule redistributes tasks and records per-question attempts, dates and account ownership. Treating a checked day as individual solves would fabricate history.

Keep the original backup unchanged. Import needs a validated version-specific identity map, representative exports with known outcomes, a read-only preview of exact matches, conflicts and unmapped fields, and a reviewed transactional, idempotent persistence path with ownership and rollback tests. No existing progress is modified for compatibility.
