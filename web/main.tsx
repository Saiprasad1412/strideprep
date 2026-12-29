import { Navigation, Info } from "./Navigation";
import { InterviewPages } from "./InterviewPages";
import { routes, labels } from "./routes";
import { Practice } from "./PracticePages";
import { Study } from "./StudyPages";
import { Account, useSession, page } from "./AccountPages";
import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Moon, Sun } from "lucide-react";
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
  planIds?: string[];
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
    [attempt, retry] = useState(0),
    [needsPlan, setNeedsPlan] = useState(false);
  useEffect(() => {
    fail(false);
    document.title =
      (["dashboard", "my-day"].includes(page)
        ? "Today"
        : Object.hasOwn(labels, page)
          ? labels[page]
          : "Page not found") + " · StridePrep";
    set(undefined);
    setNeedsPlan(false);
    if (!study || interviews || !session.state?.user) return;
    fetch("/api/catalog", { signal: AbortSignal.timeout(10000) })
      .then((res) => {
        if (res.status === 403) {
          setNeedsPlan(true);
          return { questions: [], days: [], planIds: [] };
        }
        if (!res.ok) throw Error();
        return res.json();
      })
      .then(set)
      .catch(() => fail(true));
  }, [attempt, session.state?.user?.email]);
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-10">
      <a href="#content" className="sr-only focus:not-sr-only">
        Skip to content
      </a>
      <header className="flex items-center flex-wrap gap-3 sm:gap-5 py-3">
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
          {session.state && !session.state.user && (
            <>
              <a href="/login">Sign in</a>
            </>
          )}
          <Theme {...theme} />
        </div>
      </header>
      {session.state && <Navigation signed={!!session.state.user} />}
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
          ) : needsPlan && personal ? (
            <section className="panel">
              <h1 className="text-3xl font-bold">Create your study plan</h1>
              <p>Choose your duration first to unlock practice.</p>
              <a className="primary inline-block mt-4" href="/onboarding">
                Set up your plan
              </a>
            </section>
          ) : data ? (
            <Pages
              key={JSON.stringify(session.state.user)}
              questions={data.questions}
              planIds={data.planIds}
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
                  YOUR INTERVIEW PREPARATION, YOUR PACE
                </p>
                <h1 className="text-[clamp(2.55rem,6vw,4.7rem)] font-bold tracking-[-.055em] leading-[1.02] my-6">
                  DSA and SQL,
                  <br />
                  one day at a time.
                </h1>
                <p className="max-w-sm text-[#d1e2da] leading-relaxed">
                  A structured DSA and SQL plan that fits your timeline. Build
                  consistency, track your progress and revisit mistakes.
                </p>
                <a
                  href={session.state?.user ? "/dashboard" : "/register"}
                  className="inline-flex gap-4 items-center bg-[#dbfa86] text-[#103c35] rounded-full px-6 py-3 font-semibold mt-7 hover:bg-white"
                >
                  {session.state?.user ? "Go to Today" : "Create your plan"}
                </a>
              </div>
            </section>
            <section id="how-it-works" className="pt-12 space-y-6">
              <div>
                <p className="text-xs uppercase font-bold tracking-widest">
                  How it works
                </p>
                <h2 className="text-3xl font-bold mt-2">
                  A clear path to interview readiness
                </h2>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                {[
                  [
                    "01",
                    "Choose your pace",
                    "30, 60, 90 or 100 days. We recommend 90 for balanced preparation.",
                  ],
                  [
                    "02",
                    "Practice with a plan",
                    "Work through selected DSA and SQL questions in a daily schedule with direct practice links.",
                  ],
                  [
                    "03",
                    "Make progress stick",
                    "Track completed work, revisit mistakes and review weekly so you know what to focus on next.",
                  ],
                ].map(([n, title, detail]) => (
                  <article
                    key={n}
                    className="border rounded-2xl bg-white dark:bg-white/5 p-6 space-y-3"
                  >
                    <span className="text-emerald-700 dark:text-lime-200 font-bold">
                      {n}
                    </span>
                    <h3 className="text-xl font-bold">{title}</h3>
                    <p className="leading-relaxed">{detail}</p>
                  </article>
                ))}
              </div>
              <div className="border rounded-2xl bg-white dark:bg-white/5 flex flex-wrap items-center justify-between gap-4 p-6">
                <div>
                  <h2 className="text-xl font-bold">Ready to begin?</h2>
                  <p>
                    Sign in or create an account to unlock your personalized
                    questions and study calendar.
                  </p>
                </div>
                <a
                  className="rounded-full px-5 py-3 bg-[#12483b] text-white dark:bg-[#dbfa86] dark:text-[#103c35] font-semibold"
                  href={session.state?.user ? "/dashboard" : "/register"}
                >
                  {session.state?.user ? "Open my plan" : "Get started"}
                </a>
              </div>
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
