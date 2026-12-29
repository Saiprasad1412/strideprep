# Local study navigation

Today, Practice, Revision, Progress and Calendar stay visible while studying. Account holds Profile and Settings. The public landing page explains the product and onboarding; it never loads the question catalog. After authentication the learner selects 30, 60, 90 (recommended) or 100 days and confirms a start date. The Today view shows the selected plan. Existing 90-day plans remain unchanged. The two daily URLs use the same view. Start or Continue opens the first eligible external question. Return to mark it solved. Earlier incomplete days take priority. The weekly count uses completion dates since Monday in the account time zone.

Sunday is Weekly Revision Day in the study time zone. With a plan, Today adds pending work through today, saved mistakes and up to three weak topics from the existing 30-day practice summary. Due reviews use the existing queue. The pending count includes earlier work. Dates remain active. Use Calendar to preview a skip or break before confirming. No schedule, catalog, API or record changes are required.

Legacy Core Fundamentals and Mock Interview URLs remain directly accessible for compatibility. They are outside navigation and the daily journey. Past activity can still contribute to aggregate analytics and saved review cards. The browser journey checks navigation and simulates a Sunday date on a read response. It no longer creates an interview or tests cross-account scorecard access.

| Page | URL | Implementation and scope |
| --- | --- | --- |
| Landing | / | main, catalog search, subject, level, day and external links. Registration entry tested |
| Login | /login | AccountPages, cookie session and dashboard redirect |
| Register | /register | AccountPages, validated name, email and password |
| Onboarding | /onboarding | StudyPages, first start date, preview and confirmation |
| Today | /dashboard | StudyPages, assignments, due count and progress |
| Today alias | /my-day | Same daily view |
| DSA Practice | /dsa | PracticePages, filters, status, confidence, attempts, notes, mistakes and bookmarks |
| SQL Practice | /sql | Same controls with SQL extensions |
| Legacy Core Fundamentals | /core-fundamentals | InterviewPages, 112 lessons including communication and HR |
| Legacy Mock Interviews | /mock-interviews | InterviewPages, 14 sets across six modes, Sunday suggestions, timer, autosave and navigation |
| Legacy Results | /mock-results?id=… | InterviewPages, history without id, scorecards, comparisons, explanations, follow-ups, self-ratings and retakes |
| Smart Revision | /smart-revision | PracticePages, due queue, weekly outlook, intervals, daily limit and four ratings |
| Flashcards | /flashcards | PracticePages, personal recall cards and saved reviews |
| Mistake Notebook | /mistake-notebook | PracticePages, saved mistakes |
| Bookmarks | /bookmarks | PracticePages, saved questions and notes |
| Calendar | /calendar | StudyPages, dates, breaks, skip preview, undo, pause, resume, finish and confirmed restart |
| Progress Analytics | /analytics | Insights, activity map, trends, difficulty, subjects, strengths and reviews |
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
- Sections 12, 16 and 17 have shared navigation, focus styles, status messages, theme controls, batched lists and lazy analytics. Full histories can still be expensive. Browser QA samples two viewport sizes. Screen readers, other engines, multiple physical devices and production network conditions remain unverified.
- Sections 18–20 still require portfolio packaging, diagrams, public API and deployment documentation, hosting and production verification. No external publication in this milestone.

## Stride-100 compatibility decision

No import or upload endpoint. The original index.html exports 100-days-backup.json as an array of day records. Its validator accepts 90 or 100 rows with a note and seven boolean checks per row. It can discard work keys, clear flags, pad days and normalize older versions. Flags such as sql212 and roadmapV3 describe formats. They do not establish which individual scheduled questions were solved. A day note may cover multiple problems and subjects. The new schedule redistributes tasks and records per-question attempts, dates and account ownership. Treating a checked day as individual solves would fabricate history.

Keep the original backup unchanged. Import needs a validated version-specific identity map, representative exports with known outcomes, a read-only preview of exact matches, conflicts and unmapped fields, and a reviewed transactional, idempotent persistence path with ownership and rollback tests. No existing progress is modified for compatibility.
