import { useEffect, useState, useRef } from "react";
import { page } from "./AccountPages";

type Lesson = {
  id: string;
  topic: string;
  unit: number;
  prompt: string;
  task: string;
  url: string;
  minutes: number;
  done: boolean;
};
type Question = {
  topic: string;
  prompt: string;
  options?: string[];
  kind: string;
  response: string;
  hit?: boolean | null;
  why?: string;
  reference?: string;
  rubric?: string;
  follow?: string;
  rating?: string;
};
type Attempt = {
  id: string;
  setKey: string;
  revision: number;
  deadline: string;
  finished: boolean;
  questions: Question[];
};
type Score = {
  id: string;
  key: string;
  submitted: string;
  expired: boolean;
  correct: number;
  total: number;
  ratings: string[];
};
type View = {
  reviews: { id: string; due: string; rating?: string; day?: string }[];
  token: string;
  now: string;
  timeZone: string;
  today: string;
  lessons: Lesson[];
  daily: Lesson[];
  active: boolean;
  attempt?: Attempt;
  history: Score[];
  catalog: {
    key: string;
    title: string;
    mode: string;
    level: string;
    count: number;
    topics: string[];
    minutes: number;
  }[];
  reservations: { date: string; key: string }[];
};
const endpoint = "/api/auth/challenge/interviews";
const row = "flex flex-wrap items-center gap-3";
const panel = "panel space-y-4";
const unique = (items: string[]) => Array.from(new Set(items));
const score = (s: Score) => s.correct + " / " + s.total + " objective";
const progress = (items: Lesson[]) =>
  items.filter((l) => l.done).length + " / " + items.length;
const resultUrl = (id: string) => "/mock-results?id=" + id;
const requested = new URLSearchParams(location.search).get("id");
const core = page === "core-fundamentals";
async function request(token?: string, action?: object): Promise<View> {
  const r = await fetch(endpoint, {
    signal: AbortSignal.timeout(15000),
    ...(action
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, action }),
        }
      : {}),
  });
  const v = await r.json();
  if (!r.ok) throw Error(v.error || "Unable to load interviews.");
  return v;
}
export function InterviewSummary() {
  const [v, set] = useState<View>();
  useEffect(() => {
    request()
      .then(set)
      .catch(() => {});
  }, []);
  if (!v) return null;
  const next = v.reservations.find((r) => r.date >= v.today);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <a className={panel} href="/core-fundamentals">
        <h2>Core & communication · {progress(v.lessons)}</h2>
        {v.daily.map((l) => (
          <p key={l.id}>
            {l.done ? "✓ " : ""}
            {l.topic} · Unit {l.unit} · {l.minutes} min
          </p>
        ))}
        {!v.daily.length && <p>Browse all lessons</p>}
      </a>
      <a className={panel} href="/mock-interviews">
        <h2>
          {v.active
            ? "Resume interview"
            : v.history.length + " interviews completed"}
        </h2>
        {next && (
          <p>
            Sunday · {next.date} ·{" "}
            {v.catalog.find((s) => s.key === next.key)?.title}
          </p>
        )}
        <p>
          {v.history.length
            ? "Latest · " + score(v.history[0])
            : "Choose a timed set to get your first scorecard."}
        </p>
      </a>
    </div>
  );
}

function Filter({
  items,
  label,
  value,
  change,
}: {
  items: string[];
  label: string;
  value: string;
  change: (s: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        <option value="">All</option>
        {unique(items).map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </label>
  );
}

export function InterviewPages() {
  const [v, set] = useState<View>(),
    [busy, working] = useState(false),
    [error, fail] = useState(""),
    [topic, filter] = useState(""),
    [mode, choose] = useState("");
  const lock = useRef(false);
  async function send(action?: object) {
    if (lock.current) return;
    lock.current = true;
    working(true);
    fail("");
    try {
      let next = await request(v?.token, action);
      if (!action && page === "mock-results" && requested)
        next = await request(next.token, { type: "result", id: requested });
      set(next);
      if (!core && next.attempt) {
        const a = next.attempt;
        if (a.finished) history.replaceState(null, "", resultUrl(a.id));
        else if (action) history.replaceState(null, "", "/mock-interviews");
      }
    } catch (e) {
      fail(e instanceof Error ? e.message : "Request failed.");
    } finally {
      lock.current = false;
      working(false);
    }
  }
  useEffect(() => {
    void send();
  }, []);
  const a =
    location.pathname === "/mock-results" &&
    !location.search &&
    !v?.attempt?.finished
      ? undefined
      : v?.attempt;
  const start = (key: string) => {
    window.scrollTo(0, 0);
    void send({ type: "start", key, request: crypto.randomUUID() });
  };
  const title = (key: string) => v?.catalog.find((s) => s.key === key)?.title;
  const lesson = (l: Lesson) => (
    <article key={l.id} className={panel}>
      <p className="text-sm font-semibold">
        {l.topic} · Unit {l.unit} · {l.minutes} min
      </p>
      <h2>{l.prompt}</h2>
      <p>{l.task}</p>
      <div className={row}>
        <a className="underline" href={l.url} target="_blank" rel="noreferrer">
          Study resource ↗
        </a>
        <button
          className="primary"
          disabled={busy || l.done}
          onClick={() => send({ type: "lesson", lesson: l.id })}
        >
          {l.done ? "✓ Completed" : "Mark complete"}
        </button>
      </div>
    </article>
  );
  const results = v && (
    <section className={panel}>
      <h2>Interview history</h2>
      {!v.history.length && <p>Submit a set to see your scorecard here.</p>}
      {v.history.map((s) => (
        <a className={row + " border-t pt-3"} href={resultUrl(s.id)} key={s.id}>
          <strong className="underline">{title(s.key)}</strong>
          {new Date(s.submitted).toLocaleString(undefined, {
            timeZone: v.timeZone,
          })}{" "}
          · {score(s)} · {s.ratings.length} self-rated{" "}
          {s.expired ? "· Time up" : ""}
        </a>
      ))}
    </section>
  );
  return (
    <section className="study practice space-y-6 [overflow-wrap:anywhere]">
      <nav className={row}>
        {[
          ["dashboard", "Dashboard"],
          ["core-fundamentals", "Core Fundamentals"],
          ["mock-interviews", "Mock Interviews"],
          ["mock-results", "Results"],
          ["smart-revision", "Smart Revision"],
        ].map(([route, name]) => (
          <a
            key={route}
            aria-current={
              "/" + route === location.pathname ? "page" : undefined
            }
            href={"/" + route}
          >
            {name}
          </a>
        ))}
      </nav>
      <h1 className="text-3xl font-bold tracking-tight">
        {core
          ? "Core Fundamentals"
          : a
            ? title(a.setKey)
            : page === "mock-results"
              ? "Mock results"
              : "Mock Interviews"}
      </h1>
      {error && (
        <p role="alert">
          {error}{" "}
          <a href={location.href} className="underline">
            Reload saved work
          </a>
        </p>
      )}
      {!v ? (
        busy && <p role="status">Loading your progress…</p>
      ) : core ? (
        <>
          <div className={panel}>
            <h2>{progress(v.lessons)} lessons complete</h2>
            <progress
              className="w-full accent-emerald-600"
              value={v.lessons.filter((l) => l.done).length}
              max={v.lessons.length}
            />
            <Filter
              items={v.lessons.map((l) => l.topic)}
              label="Subject"
              value={topic}
              change={filter}
            />
          </div>
          {!topic && !!v.daily.length && (
            <>
              <h2>Today · {v.today}</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {v.daily.map(lesson)}
              </div>
            </>
          )}
          {unique(v.lessons.map((l) => l.topic))
            .filter((t) => !topic || topic === t)
            .map((t) => {
              const group = v.lessons.filter((l) => l.topic === t);
              return (
                <details key={t} open={!!topic} className="border-t py-2">
                  <summary>
                    {t} · {progress(group)}
                  </summary>
                  <div className="grid gap-4 md:grid-cols-2">
                    {group.map(lesson)}
                  </div>
                </details>
              );
            })}
        </>
      ) : a?.finished ? (
        <>
          <Scorecard {...{ a, v, busy, send, start }} />
          {results}
        </>
      ) : a ? (
        <Runner key={a.id} {...{ a, busy, send, error }} now={v.now} />
      ) : (
        <>
          {page !== "mock-results" && (
            <>
              <section className="rounded-3xl p-6 bg-[#103c35] text-white space-y-3">
                <h2>Before you start</h2>
                <p>
                  Choose one set. The clock runs even if you leave. Wait for
                  “Saved” before leaving. At the deadline only saved answers
                  count.
                </p>
                <p>
                  Use short exact answers for objective questions. Assess
                  written answers against the rubric after submission. Code and
                  SQL stay as text.
                </p>
              </section>
              <details
                id="sundays"
                open={location.hash === "#sundays"}
                className={panel}
              >
                <summary>
                  Sunday reservations · {v.timeZone} · {v.reservations.length}
                </summary>
                {!v.reservations.length && (
                  <a href="/onboarding" className="underline">
                    Start a challenge for Sunday reservations
                  </a>
                )}
                {v.reservations.map((r) => (
                  <div key={r.date} className={row}>
                    <b>{r.date}</b>
                    {title(r.key)} ·{" "}
                    {v.catalog.find((s) => s.key === r.key)?.minutes} min
                    <button disabled={busy} onClick={() => start(r.key)}>
                      Start set
                    </button>
                  </div>
                ))}
              </details>
              <div className={row}>
                <Filter
                  items={v.catalog.map((s) => s.mode)}
                  label="Mode"
                  value={mode}
                  change={choose}
                />
                <Filter
                  items={v.catalog.flatMap((s) => s.topics)}
                  label="Topic"
                  value={topic}
                  change={filter}
                />
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {v.catalog
                  .filter(
                    (s) =>
                      (!mode || mode === s.mode) &&
                      (!topic || s.topics.includes(topic)),
                  )
                  .map((s) => (
                    <article className={panel} key={s.key}>
                      <p className="text-sm font-semibold">
                        {s.mode} · {s.level}
                      </p>
                      <h2>{s.title}</h2>
                      <p>{s.topics.join(" · ")}</p>
                      <div className={row}>
                        <button
                          className="primary"
                          disabled={busy}
                          onClick={() => start(s.key)}
                        >
                          {v.history.some((h) => h.key === s.key)
                            ? "Retake"
                            : "Start interview"}
                        </button>
                        {s.minutes} min · {s.count} questions
                      </div>
                    </article>
                  ))}
                {!v.catalog.some(
                  (s) =>
                    (!mode || mode === s.mode) &&
                    (!topic || s.topics.includes(topic)),
                ) && <p>No sets match. Clear a filter.</p>}
              </div>
            </>
          )}
          {results}
        </>
      )}
    </section>
  );
}

type Controls = {
  a: Attempt;
  busy: boolean;
  send: (action: object) => Promise<void>;
};
function Runner({
  a,
  busy,
  send,
  now,
  error,
}: Controls & { now: string; error: string }) {
  const [index, select] = useState(0);
  const q = a.questions[index];
  const [draft, edit] = useState(q.response);
  const pendingSince = useRef<number | null>(null);
  const dirty = draft !== q.response;
  const [end] = useState(
    () => performance.now() + Date.parse(a.deadline) - Date.parse(now),
  );
  const [left, tick] = useState(() =>
    Math.ceil((end - performance.now()) / 1000),
  );
  const save = () =>
    send({
      type: "save",
      index,
      response: draft,
      id: a.id,
      revision: a.revision,
    });
  const submit = () => send({ type: "submit", id: a.id, revision: a.revision });
  useEffect(() => {
    const timer = setInterval(
      () => tick(Math.max(0, Math.ceil((end - performance.now()) / 1000))),
      250,
    );
    return () => clearInterval(timer);
  }, [end]);
  useEffect(() => {
    if (!busy && left <= 0 && !error) void submit();
  }, [left, busy, error]);
  useEffect(() => {
    if (!dirty || busy) {
      pendingSince.current = null;
      return;
    }
    pendingSince.current ??= performance.now();
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    const delay = Math.min(
      800,
      4000 - (performance.now() - pendingSince.current),
    );
    const timer = !error ? setTimeout(save, delay) : undefined;
    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty, draft, busy, error]);
  return (
    <article className={panel}>
      <div className={row}>
        <strong role="timer" className="text-2xl tabular-nums">
          {left > 0
            ? Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0")
            : "Time up"}
        </strong>
        <span role="status">
          {busy ? "Saving…" : dirty ? "Unsaved changes" : "Saved"}
        </span>
        {error && dirty && left > 0 && (
          <button onClick={save}>Retry save</button>
        )}
      </div>
      <div className={row}>
        {a.questions.map((item, i) => (
          <button
            key={i}
            className={i === index ? "primary" : ""}
            disabled={dirty || busy || left <= 0}
            onClick={() => {
              select(i);
              edit(item.response);
            }}
          >
            {i + 1}
            {item.response.trim() ? " ✓" : ""}
          </button>
        ))}
      </div>
      <p>
        {q.topic} · {q.kind}
      </p>
      <h2 id="prompt">{q.prompt}</h2>
      {q.options ? (
        <div className={row}>
          {q.options.map((o) => (
            <button
              disabled={left <= 0}
              key={o}
              aria-pressed={draft === o}
              className={draft === o ? "primary" : ""}
              onClick={() => edit(o)}
            >
              {o}
            </button>
          ))}
        </div>
      ) : (
        <textarea
          aria-labelledby="prompt"
          rows={6}
          disabled={left <= 0}
          value={draft}
          maxLength={2000}
          onChange={(e) => edit(e.target.value)}
        />
      )}
      <div className={row}>
        <button
          className="primary"
          disabled={dirty || busy || left <= 0}
          onClick={() => {
            if (
              confirm(
                "Submit permanently with " +
                  a.questions.filter((item) => !item.response.trim()).length +
                  " unanswered?",
              )
            )
              void submit();
          }}
        >
          Submit interview
        </button>{" "}
        {a.questions.filter((item) => item.response.trim()).length} of{" "}
        {a.questions.length} answered
      </div>
    </article>
  );
}

function Scorecard({
  v,
  a,
  busy,
  send,
  start,
}: Controls & { v: View; start: (key: string) => void }) {
  const current = v.history.find((h) => h.id === a.id)!;
  const prev = v.history
    .slice(v.history.indexOf(current) + 1)
    .find((h) => h.key === current.key);
  const weak = unique(
    a.questions
      .filter((q) => q.hit === false || (q.rating && q.rating !== "Clear"))
      .map((q) => q.topic),
  );
  return (
    <>
      <section className={panel}>
        <h2>
          {score(current)} · {current.expired ? "Time up" : "Submitted"}
        </h2>
        {prev && <p>Previous attempt · {score(prev)}</p>}
        <p>
          {current.ratings.length} of {a.questions.length - current.total}{" "}
          written answers assessed. Ratings are final and separate from the
          objective score.
        </p>
        <p>
          Choose Again for missing or incorrect reasoning, Partial for some
          rubric points and Clear when you meet all of them.
        </p>
        {!!weak.length && (
          <p>
            Revisit {weak.join(", ")} in{" "}
            <a className="underline" href="/smart-revision">
              Smart Revision
            </a>
            . Explain the missed step before revealing each answer.
          </p>
        )}
        {v.active ? (
          <a href="/mock-interviews">Resume open interview</a>
        ) : (
          <button disabled={busy} onClick={() => start(current.key)}>
            Retake · {v.catalog.find((s) => s.key === current.key)?.minutes} min
          </button>
        )}
      </section>
      {a.questions.map((q, index) => (
        <article key={index} className={panel}>
          <strong>
            {q.topic} ·{" "}
            {q.hit === null
              ? q.rating || "Assess yourself"
              : q.hit
                ? "Correct"
                : "Missed"}
          </strong>
          <h2>{q.prompt}</h2>
          <p className="whitespace-pre-wrap border-l-4 pl-4">
            {q.response.trim() ? q.response : "Unanswered"}
          </p>
          <p>
            <b>Reference · </b>
            {q.reference && q.reference + " · "}
            {q.why}
          </p>
          {q.rubric && (
            <p>
              <b>Rubric · </b>
              {q.rubric}
            </p>
          )}
          {!q.rating && q.rubric && (
            <div className={row}>
              {["Again", "Partial", "Clear"].map((rating) => (
                <button
                  key={rating}
                  disabled={busy || (!q.response.trim() && rating !== "Again")}
                  onClick={() =>
                    send({ type: "rate", id: a.id, index, rating })
                  }
                >
                  {rating}
                </button>
              ))}
            </div>
          )}
          <p>
            <b>Follow-up · </b>
            {q.follow}
          </p>
          {v.reviews
            .filter((r) => r.id === "mock-" + a.setKey + "-" + index)
            .map((r) => (
              <p key={r.id} className="border-t pt-3 text-sm">
                Current review card ·{" "}
                {r.rating && r.rating + " on " + r.day + " · "}Due {r.due}
              </p>
            ))}
        </article>
      ))}
    </>
  );
}
