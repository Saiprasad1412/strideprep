import { useState } from "react";
import {
  Compass,
  BookOpen,
  CalendarDays,
  UserRound,
  ChevronDown,
} from "lucide-react";
import { page } from "./AccountPages";
import { labels } from "./routes";
const groups = [
  {
    title: "Plan",
    Icon: CalendarDays,
    links: ["dashboard", "my-day", "calendar", "analytics"],
  },
  {
    title: "Practice",
    Icon: BookOpen,
    links: [
      "dsa",
      "sql",
      "core-fundamentals",
      "mock-interviews",
      "mock-results",
    ],
  },
  {
    title: "Review",
    Icon: Compass,
    links: ["smart-revision", "flashcards", "mistake-notebook", "bookmarks"],
  },
  {
    title: "Account",
    Icon: UserRound,
    links: ["profile", "settings", "about", "privacy"],
  },
];
export function Navigation({ signed }: { signed: boolean }) {
  const [open, toggle] = useState(false);
  const active = groups.find((g) => g.links.includes(page));
  return (
    <nav
      aria-label="Main"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          toggle(false);
          e.currentTarget.querySelector("button")?.focus();
        }
      }}
      className="mb-6 text-sm font-semibold rounded-2xl border bg-white dark:bg-white/5 shadow-sm"
    >
      <div className="flex items-center p-2 gap-1 flex-wrap">
        <button
          className="flex gap-2 items-center mr-auto rounded-xl bg-[#12483b] dark:bg-[#dbfa86] text-white dark:text-[#103c35] px-4 py-3"
          aria-controls="directory"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          Menu <ChevronDown size={16} className={open ? "rotate-180" : ""} />
        </button>
        {!signed && (
          <a className="px-3 sm:hidden" href="/register">
            Register
          </a>
        )}
        {!signed &&
          ["about", "privacy"].map((path) => (
            <a
              key={path}
              href={"/" + path}
              aria-current={page === path ? "page" : undefined}
              className="hidden sm:block px-4 aria-[current]:underline"
            >
              {labels[path]}
            </a>
          ))}
        {signed &&
          !open &&
          (active?.links ?? groups[0].links).map((path) => (
            <a
              key={path}
              className="hidden lg:block px-3 py-2 rounded-xl aria-[current]:bg-emerald-100 aria-[current]:text-emerald-950"
              aria-current={path === page ? "page" : undefined}
              href={"/" + path}
            >
              {labels[path]}
            </a>
          ))}
        {signed && (
          <span className="lg:hidden px-2 text-center">
            {active ? labels[page] : "Study space"}
          </span>
        )}
        <a className="px-2 sm:hidden" href="/#catalog">
          Catalog
        </a>
      </div>
      <div id="directory" hidden={!open}>
        <div className="border-t grid grid-cols-2 md:grid-cols-4 gap-4 p-4">
          {groups.map(({ title, Icon, links }) => (
            <div key={title}>
              <p className="flex items-center gap-2 text-emerald-700 dark:text-lime-200 mb-2">
                <Icon size={17} />
                {title}
              </p>
              {links.map((path) => (
                <a
                  className="block py-2 aria-[current]:underline"
                  aria-current={path === page ? "page" : undefined}
                  key={path}
                  href={"/" + path}
                >
                  {labels[path]}
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}
export function Info({ signed }: { signed: boolean }) {
  const about = page === "about",
    privacy = page === "privacy";
  return (
    <article className="max-w-2xl mx-auto rounded-3xl border bg-white dark:bg-white/5 p-7 sm:p-12 space-y-5 leading-relaxed">
      <p className="text-xs uppercase font-bold tracking-widest text-emerald-700 dark:text-lime-200">
        {about ? "90 active days" : privacy ? "Local preview" : "404"}
      </p>
      <h1 className="font-bold text-4xl tracking-tight">
        {about
          ? "About StridePrep"
          : privacy
            ? "Privacy Policy"
            : "Page not found"}
      </h1>
      {about ? (
        <>
          <p>
            StridePrep pairs 212 algorithm problems with 212 SQL questions.
            Choose a start date, then work through four or five questions per
            active day. Preview a break in Calendar to see how your finish date
            changes.
          </p>
          <h2 className="text-xl font-bold">Beyond the question list</h2>
          <p>
            Practice explaining your reasoning in core lessons and timed
            interviews. Objective answers use fixed checks. Compare written
            answers with a rubric and bring weak topics back through Smart
            Revision.
          </p>
          <a className="block underline" href="/#catalog">
            Browse all 424 questions
          </a>
        </>
      ) : privacy ? (
        <>
          <p>
            Registration stores your name, email, password hash and study time
            zone in the local PostgreSQL database. Your browser uses a session
            cookie to sign you in and stores your theme choice locally.
          </p>
          <h2 className="text-xl font-bold">Your study records</h2>
          <p>
            The server saves schedules, activity, notes, cards, preferences and
            interview responses to show progress and plan reviews. Interview
            drafts can save automatically. Keep secrets out of your answers.
          </p>
          <p>
            Signing out ends access from this session. Records remain in the
            database after sign-out and archived runs remain after restart. This
            preview has no self-service deletion. Ask the local database
            administrator about removal.
          </p>
          <p>
            External practice sites receive your visit when you follow their
            links and have their own privacy policies.
          </p>
        </>
      ) : (
        <p>
          This address doesn’t match a StridePrep page. Check the spelling or
          choose a destination from the menu.
        </p>
      )}
      <a
        className="inline-block rounded-full px-5 py-3 bg-[#12483b] text-white dark:bg-[#dbfa86] dark:text-[#103c35] font-semibold"
        href={signed ? "/dashboard" : about ? "/register" : "/"}
      >
        {signed ? "Go to dashboard" : about ? "Create account" : "Back to home"}
      </a>
    </article>
  );
}
