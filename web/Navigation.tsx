import { useState, useEffect, useRef } from "react";
import { ChevronDown, UserRound, CalendarDays } from "lucide-react";
import { page } from "./AccountPages";
import { labels } from "./routes";

export function Navigation({ signed }: { signed: boolean }) {
  const [open, set] = useState("");
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!nav.current?.contains(e.target as Node)) set("");
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  const current = ["my-day", "onboarding"].includes(page) ? "dashboard" : page;
  function link(path: string, name = labels[path]) {
    return (
      <a
        key={path}
        href={"/" + path}
        aria-current={current === path ? "page" : undefined}
      >
        {name}
      </a>
    );
  }
  function group(name: string, paths: string[]) {
    return (
      <div className="group-links">
        <button
          aria-label={name}
          aria-expanded={open === name}
          aria-controls={name}
          data-active={paths.includes(current)}
          onClick={() => set(open === name ? "" : name)}
        >
          {name === "Account" ? <UserRound size={19} /> : name}
          <ChevronDown size={14} />
        </button>
        <div hidden={open !== name} id={name}>
          {paths.map((p) =>
            link(p, p === "smart-revision" ? "Due revision" : labels[p]),
          )}
        </div>
      </div>
    );
  }
  return (
    <nav
      ref={nav}
      className="primary-nav"
      aria-label="Main"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set("");
      }}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          nav.current
            ?.querySelector<HTMLButtonElement>("button[aria-expanded=true]")
            ?.focus();
          set("");
        }
      }}
    >
      {signed ? (
        <>
          {link("dashboard", "Today")}
          {group("Practice", ["dsa", "sql"])}
          {group("Revision", [
            "smart-revision",
            "flashcards",
            "mistake-notebook",
            "bookmarks",
          ])}
          {link("analytics", "Progress")}
          <a
            href="/calendar"
            aria-label="Calendar"
            aria-current={page === "calendar" ? "page" : undefined}
          >
            <CalendarDays size={18} />
            <span className="hidden sm:inline">Calendar</span>
          </a>
          {group("Account", ["profile", "settings"])}
        </>
      ) : (
        <>
          <a href="/#catalog">Catalog</a>
          {link("about")}
          {link("privacy")}
          {link("register", "Create account")}
        </>
      )}
    </nav>
  );
}
export function Info({ signed }: { signed: boolean }) {
  const about = page === "about",
    privacy = page === "privacy";
  return (
    <article className="max-w-2xl mx-auto rounded-3xl border bg-white dark:bg-white/5 p-7 sm:p-12 space-y-5 leading-relaxed">
      <p className="text-xs uppercase font-bold tracking-widest text-emerald-700 dark:text-lime-200">
        {about ? "90 active days" : privacy ? "Data & privacy" : "404"}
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
            Bookmark questions, save notes and revisit mistakes when reviews
            are due.
          </p>
          <a className="block underline" href="/#catalog">
            Browse all 424 questions
          </a>
        </>
      ) : privacy ? (
        <>
          <p>
            Registration stores your name, email, password hash and study time
            zone in the PostgreSQL database for this app. The hosted instance uses
            a cloud database. Your browser uses a session cookie to sign you
            in and stores your theme choice locally.
          </p>
          <h2 className="text-xl font-bold">Your study records</h2>
          <p>
            The server saves schedules, activity, notes, cards, preferences and
            responses, including drafts from older features. Keep secrets out
            of your notes and answers.
          </p>
          <p>
            Signing out ends access from this session. Records remain in the
            database after sign-out and archived runs remain after restart. This
            app does not yet have self-service deletion. Contact the service
            operator privately to request removal.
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
        {signed ? "Go to Today" : about ? "Create account" : "Back to home"}
      </a>
    </article>
  );
}
