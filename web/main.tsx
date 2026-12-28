import { Navigation, Info } from "./Navigation";
import { InterviewPages } from "./InterviewPages";
import { routes, labels } from "./routes";
import { Practice } from "./PracticePages";
import { Study } from "./StudyPages";
import { Account, useSession, page } from "./AccountPages";
import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDown,
  ArrowUpRight,
  Moon,
  Sun,
  Search,
  Database,
  Code2,
  Clock3,
} from "lucide-react";
import "./style.css";

type Question = {
  id: string;
  subject: string;
  difficulty: string;
  title: string;
  concept: string;
  minutes: number;
  url: string;
  extension: string;
};
type Catalog = {
  questions: Question[];
  days: { day: number; ids: string[] }[];
};

function useTheme() {
  const [preference, choose] = useState<string>(
    () => localStorage.theme || "system",
  );
  const [system, setSystem] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const dark = preference === "system" ? system : preference === "dark";
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const change = () => setSystem(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  function update(value: string) {
    if (value === "system") localStorage.removeItem("theme");
    else localStorage.theme = value;
    choose(value);
  }
  return { dark, preference, update };
}
function Theme({ dark, update }: ReturnType<typeof useTheme>) {
  return (
    <button
      className="p-2 border rounded-full"
      aria-label={dark ? "Use light theme" : "Use dark theme"}
      onClick={() => {
        update(dark ? "light" : "dark");
      }}
    >
      {dark ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
}

function Summit() {
  return (
    <svg
      aria-hidden="true"
      className="absolute h-full w-full inset-0"
      viewBox="0 0 640 460"
      preserveAspectRatio="xMaxYMax slice"
    >
      <circle cx="458" cy="192" r="115" fill="#dbfa86" />
      <path
        fill="#789e89"
        d="M0 460L230 229 286 257 361 194 420 241 640 93V460Z"
      />
      <path
        fill="#37675a"
        d="M0 460L173 332 213 344 406 216 458 152 564 258 640 215V460Z"
      />
      <path
        fill="#16453e"
        d="M0 460L338 324 458 152 448 239 477 286 640 229V460Z"
      />
      <path fill="#0a322f" d="M0 460L278 393 501 301 640 277V460Z" />
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          transform={"translate(0 " + i * 12 + ")"}
          d="M200 471Q380 408 465 350T660 288"
          fill="none"
          stroke="#598777"
          opacity=".45"
        />
      ))}
      <path
        d="M245 470Q570 355 420 342T425 263Q492 243 437 222L458 152"
        fill="none"
        stroke="#e3ff99"
        strokeWidth="3"
        strokeDasharray="6 6"
      />
      <path
        d="M458 153V98L503 110 458 124"
        stroke="#103c33"
        strokeWidth="4"
        fill="#103c33"
      />
    </svg>
  );
}

function Library({ data }: { data: Catalog }) {
  const [query, search] = useState(""),
    [track, choose] = useState("All"),
    [level, filter] = useState(""),
    [day, select] = useState("");
  const [limit, show] = useState(12);
  const byId = new Map(data.questions.map((q) => [q.id, q]));
  const rows = data.days
    .filter((d) => !day || d.day === Number(day))
    .flatMap((d) => d.ids.map((id) => ({ ...byId.get(id)!, day: d.day })))
    .filter(
      (q) =>
        (track === "All" || track === q.subject) &&
        (!level || level === q.difficulty) &&
        (q.title + " " + q.concept + " " + q.id)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
  return (
    <>
      <div
        className="flex flex-wrap gap-3 items-center mt-7"
        onChange={() => show(12)}
      >
        <div className="flex p-1 rounded-xl bg-stone-200/60 dark:bg-white/10">
          {["All", "DSA", "SQL"].map((t) => (
            <button
              key={t}
              aria-pressed={track === t}
              className="px-4 py-2 rounded-lg text-sm font-semibold aria-pressed:bg-white aria-pressed:text-emerald-950 aria-pressed:shadow-sm"
              onClick={() => {
                choose(t);
                show(12);
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <label className="flex flex-1 gap-3 items-center border rounded-xl px-4 h-12 min-w-52">
          <Search size={18} />
          <input
            className="bg-transparent w-full min-w-0"
            type="search"
            aria-label="Search questions"
            placeholder="Search by title or concept"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <select
          aria-label="Difficulty"
          value={level}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All levels</option>
          {["Easy", "Medium", "Hard"].map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <select
          aria-label="Active day"
          value={day}
          onChange={(e) => select(e.target.value)}
        >
          <option value="">All days</option>
          {data.days.map((d) => (
            <option key={d.day} value={d.day}>
              Day {d.day}
            </option>
          ))}
        </select>
      </div>
      <p role="status" className="my-5 text-sm opacity-75">
        {rows.length
          ? rows.length + " questions"
          : "No matches. Try another title or clear a filter."}
      </p>
      <div className="rounded-2xl border bg-white dark:bg-white/5 empty:hidden">
        {rows.slice(0, limit).map((q) => (
          <article
            key={q.id}
            className="border-b last:border-0 px-4 sm:px-6 py-5 flex gap-4 items-center"
          >
            <div className="hidden sm:grid w-14 justify-items-center gap-1 text-xs font-bold">
              {q.subject === "SQL" ? <Database /> : <Code2 />}
              {q.subject}
            </div>
            <div className="flex-1">
              <p className="text-xs opacity-75 mb-1">
                <span className="sm:hidden">{q.subject} &middot; </span>Day{" "}
                {q.day} &middot; {q.concept}
              </p>
              <a
                className="font-semibold hover:underline"
                href={q.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {q.title} <ArrowUpRight size={16} className="inline" />
              </a>
              {q.extension && (
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer">SQL extension</summary>
                  {q.extension}
                </details>
              )}
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-7 text-sm">
              <span className={q.difficulty}>{q.difficulty}</span>
              <span className="flex gap-1 items-center opacity-75">
                <Clock3 size={14} />
                {q.minutes} min
              </span>
            </div>
          </article>
        ))}
      </div>
      {limit < rows.length && (
        <button
          className="block mx-auto mt-6 rounded-full border px-6 py-3"
          onClick={() => show(limit + 24)}
        >
          Show more
        </button>
      )}
    </>
  );
}

function App() {
  const session = useSession();
  const theme = useTheme();
  const personal = Object.hasOwn(routes, page);
  const interviews = [
    "core-fundamentals",
    "mock-interviews",
    "mock-results",
  ].includes(page);
  const Pages = personal ? Practice : Study;
  const study =
    interviews ||
    personal ||
    ["dashboard", "analytics", "onboarding", "calendar", "my-day"].includes(
      page,
    );
  const account = [
    "profile",
    "settings",
    "account",
    "register",
    "login",
    "forgot",
    "reset",
  ].includes(page);
  const [data, set] = useState<Catalog>(),
    [failed, fail] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    fail(false);
    document.title =
      (Object.hasOwn(labels, page) ? labels[page] : "Page not found") +
      " · StridePrep";
    if (page && (!study || interviews)) return;
    fetch("/api/catalog", { signal: AbortSignal.timeout(10000) })
      .then((res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then(set)
      .catch(() => fail(true));
  }, [attempt]);
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-10">
      <a href="#content" className="sr-only focus:not-sr-only">
        Skip to content
      </a>
      <header className="flex items-center flex-wrap gap-3 sm:gap-5 py-6">
        <a
          href="/"
          className="mr-auto flex items-center gap-2 font-bold tracking-tight text-xl"
        >
          <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
            <rect width="34" height="34" rx="10" fill="#12483b" />
            <path
              d="M5 24L14 10H20L11 24ZM15 24L24 10H30L21 24Z"
              fill="#daff87"
            />
          </svg>
          StridePrep
        </a>
        <div className="flex gap-4 items-center text-sm font-semibold">
          <a className="hidden sm:block" href="/#catalog">
            Catalog
          </a>
          <a
            className="hidden sm:block"
            href={session.state?.user ? "/dashboard" : "/register"}
          >
            {session.state?.user ? "Dashboard" : "Create account"}
          </a>
          <a href={session.state?.user ? "/profile" : "/login"}>
            {session.state?.user ? "Profile" : "Sign in"}
          </a>
          <Theme {...theme} />
        </div>
      </header>
      <Navigation signed={!!session.state?.user} />
      <main id="content" tabIndex={-1}>
        {study ? (
          session.error ? (
            <p role="alert">
              Could not verify session.{" "}
              <a href="" className="underline">
                Retry
              </a>
            </p>
          ) : !session.state ? (
            <p role="status">Checking session…</p>
          ) : !session.state.user ? (
            <a className="underline" href="/login">
              Sign in to continue
            </a>
          ) : interviews ? (
            <InterviewPages />
          ) : failed ? (
            <div role="alert">
              Could not load the study catalog. Check your connection.{" "}
              <button className="underline" onClick={() => retry(attempt + 1)}>
                Retry loading questions
              </button>
            </div>
          ) : data ? (
            <Pages
              key={JSON.stringify(session.state.user)}
              questions={data.questions}
            />
          ) : (
            <p
              role="status"
              className="rounded-xl bg-stone-500/10 p-8 motion-safe:animate-pulse"
            >
              Loading questions…
            </p>
          )
        ) : account ? (
          <Account session={session} theme={theme} />
        ) : page ? (
          <Info signed={!!session.state?.user} />
        ) : (
          <>
            <section className="relative overflow-hidden rounded-[28px] bg-[#103c35] text-white">
              <div className="absolute bottom-0 right-0 w-full h-56 md:w-[55%] md:h-full illustration">
                <Summit />
              </div>
              <div className="relative p-7 pb-56 md:p-14">
                <p className="text-xs font-bold uppercase tracking-[.2em] text-[#dbfa86]">
                  90 active days &nbsp; / &nbsp; 424 questions
                </p>
                <h1 className="text-[clamp(2.55rem,6vw,4.7rem)] font-bold tracking-[-.055em] leading-[1.02] my-6">
                  Interview prep,
                  <br />
                  one day at a time.
                </h1>
                <p className="max-w-sm text-[#d1e2da] leading-relaxed">
                  Build your DSA and SQL skills side by side. Each day pairs
                  four or five questions with a time estimate.
                </p>
                <a
                  href="#catalog"
                  className="inline-flex gap-4 items-center bg-[#dbfa86] text-[#103c35] rounded-full px-6 py-3 font-semibold mt-7 hover:bg-white"
                >
                  Explore questions <ArrowDown size={18} />
                </a>
              </div>
            </section>
            <section id="catalog" className="pt-12">
              <h2 className="text-3xl font-bold tracking-tight">
                Question catalog
              </h2>
              {failed ? (
                <p role="alert" className="my-6">
                  Could not load questions.{" "}
                  <button
                    className="underline"
                    onClick={() => retry(attempt + 1)}
                  >
                    Retry
                  </button>
                </p>
              ) : data ? (
                <Library data={data} />
              ) : (
                <div
                  role="status"
                  className="mt-5 p-8 bg-stone-500/10 motion-safe:animate-pulse rounded-xl"
                >
                  Loading questions...
                </div>
              )}
            </section>
          </>
        )}
      </main>
      <footer className="flex gap-5 text-sm font-semibold border-t mt-14 pt-6">
        <a href="/">StridePrep</a>
        <a className="ml-auto" href="/about">
          About
        </a>
        <a href="/privacy">Privacy</a>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
