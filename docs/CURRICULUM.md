# StridePrep curriculum v1

Run from D:\StridePrep with Node 20.18.0. No dependencies or network required.

    node --test curriculum/index.test.mjs
    node curriculum/private-audit.mjs
    node curriculum/index.mjs

The first command validates the committed UTF-8 LF outputs, including the pinned v1 catalog digest and deterministic schedule and movement report. Only the last two commands require the private backup. The private audit checks four original byte hashes and exact agreement with the catalog. The importer validates before rewriting the three outputs. It reads single-line JSON declarations and one physical CSV line per record, including quoted commas and doubled quotes. It never executes the legacy HTML.

## Source reconciliation

The README explains the single-browser workflow, the fixed calendar and manual results. verify.py checks totals, uniqueness, distributions and daily caps for the original 100 days. It does not reconcile CSV metadata. The new importer compares each ordered seven-field CSV row with the corresponding embedded record, including punctuation, day, URL, extension and case. All 424 match. No duplicate subject/title pairs, IDs or normalized URLs. Identity here means source identity, without claiming two different sites never teach equivalent exercises.

| Track | Easy | Medium | Hard | Total |
| --- | ---: | ---: | ---: | ---: |
| DSA | 60 | 112 | 40 | 212 |
| SQL | 118 | 54 | 40 | 212 |

In [catalog.json](../curriculum/catalog.json), sourceRow counts the header as row 1. DSA uses plan.ids, names, level and plan.topic. The concept is the original daily topic, sometimes shared by different techniques. The broader plan.title and English prompts remain in the backup. DSA IDs use LeetCode numbers. SQL uses sqlDays tuples and the exact host as the CSV concept field. The CSV has no SQL topic taxonomy. SQL IDs use the first 24 hexadecimal characters of SHA-256 over the exact URL. A URL correction needs an alias to retain progress. Neither ID depends on scheduling, titles or difficulty. SQL sourceKey is a one-based lookup in this frozen sequence only.

All 17 extensions match verbatim, each attached to one SQL Hard, with no extra task or replacement link. The index below uses SQL sourceKey and shorthand for the additional work.

| Keys | Extension themes in key order |
| --- | --- |
| 34, 41, 52, 59 | Recommendation chains, occupation pivot, tree statistics, retention cohorts |
| 70, 78, 79, 84 | Contest ties, price gaps, consecutive runs, interval merging |
| 97, 114, 117, 122 | Bus capacity, symmetric pair counts, monthly winners, rolling revenue |
| 126, 134, 147, 160, 196 | Mutual friends, coordinate rounding, revenue streaks, salary bands, monthly rank changes |

Run extensions separately as suggested by the original README. Only assignment metadata and source-specific extension instructions are carried forward. No external statements or solutions were imported.

### Link review

All URLs parse as HTTPS and match the original. All 212 DSA links open number searches, which may require selecting the intended result. SQL has 93 LeetCode links, 71 PGExercises, 30 HackerRank and 18 SQLBolt lessons. LeetCode SQL title slugs agree after punctuation normalization. Some HackerRank paths use alternate names, for example SQL 54 New Companies uses the-company and 70 Top Competitors uses full-score. Preserve these for manual review. SQLBolt's review sits between lessons 4 and 6 in both inputs. No extra lesson was inferred. No live checks were made. Availability, redirects, login requirements and current provider ratings remain unverified. Levels are plan labels, especially for extended SQL work.

## Scheduling decisions

[schedule.json](../curriculum/schedule.json) stores active day, ordered IDs and minutes. Each track gets two or three assignments daily. There are 64 five-task days and 26 four-task days. Days 1–9 and 11 have no Hard. Each remaining day has one. The estimate is 12,210 minutes or 203.5 hours, averaging 135.7 minutes per day with a 90–155 minute range. Allow 20/35/55 minutes for DSA and 15/25/40 for SQL in increasing difficulty, plus 10 for an extension. These are practice time boxes including a first review. Mastery or debugging can take longer. Core study, mocks and revision need separate budgets.

With 80 Hards there are only ten days of slack. In strict DSA order the first Hard is assignment 35, so at three per day it cannot appear before day 12. Keeping the combined source Hard order would then leave only 79 slots. The scheduler keeps all 80 Hards in original combined order and allows them to pass regular work or wait for foundations. For example, heap work 703 and 215 advances ahead of sliding median 480. The original day 43 median came before day 51 heap foundations.

The foundations table in [index.mjs](../curriculum/index.mjs) resolves every Hard to prior-day Easy and Medium IDs. Examples include grid traversal before island merging, tree traversal before serialization, counting and recurrence before DP, self-joins before recursive chains, and date series and aggregation before rolling revenue. These are curated building blocks. Some advanced techniques such as recursive CTEs first occur in a Hard extension. The source offers no dedicated introductory exercise for every technique. Easy and Medium may interleave or share a day, but both must precede their dependent Hard.

For each subject, start with the 172 non-Hards in source order. Working backward from Hard index i (zero-based), promote dependencies outside the first floor((10+i) × 172 / 90) + 6 positions to that boundary. Six is a tuned allowance for faster early progress, preserving more source order. This is a heuristic for this snapshot. The actual prior-day rule is enforced separately. Among non-Hards only 34 DSA foundations and SQL 39 and 49 pass other regular tasks. The test pins their exact identities. [movement.json](../curriculum/movement.json) lists every old and new subject position, both days and every same-track ID passed. A change of day alone need not imply reordering.

Dynamic programming tracks consumed prefixes of both regular queues and the combined Hard queue. It limits regular prefix imbalance to ten and minimizes squared minute deviations from the mean plus three times squared deviations from scaled source day (0.9 × original day), summed per assignment for the latter. Fixed transition order resolves ties. Optimality is limited to these queues and bounds. Infeasibility stops generation. Tests independently check coverage, prerequisite timing, order exceptions, workload, source hashes and reproducibility.

## Tracks outside the 424 and next implementation boundary

The original HTML uses 15 core rows with eight parallel tasks each (120 cells). The visible core branch reads course and topicsCore for OS, DBMS, CN, Java OOP, Linux, Git, Testing and Software Engineering. These are absent from the CSV. The separate design track filters four entries from 77, leaving 73 sessions after the core block with Sundays skipped. Exclude System Design and dedicated Debugging Practice. Carry OOP, DBMS, OS, CN and Git forward, add explicit GitHub practice and review the remaining supporting topics separately.

English prompts are attached to plan days, with spoken practice on non-Sundays. Fourteen calendar Sunday sessions combine English, HR and technical practice with manual scoring. The old hint reviews use two and seven days. None is a CSV assignment. The old localStorage migration uses positional SQL slots and DSA numbers. Future backup import should resolve the original version and slot to a stable ID before attaching completion data.

Next establish a TypeScript workspace for React/Vite and Express/Prisma/PostgreSQL. Seed versioned questions, prerequisites and ordered template slots with uniqueness constraints. Keep user progress separate. Test seed idempotence and round-trip the same 424 IDs before implementing calendar dates, pauses or skips. Then allocate core and communication time, schedule mocks by local Sunday and budget spaced review separately. No application, database or service is part of this milestone.
