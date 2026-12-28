import { lazy, Suspense } from "react";
const Insights = lazy(() => import("./Insights"));
const analysis = page === "analytics";
const overview = analysis || page === "dashboard";
import { InterviewSummary } from "./InterviewPages";
import { useState, useEffect } from "react";
import { page } from "./AccountPages";
import { CalendarDays, CheckCircle2, ArrowUpRight } from "lucide-react";
export type Question = {
  id: string;
  title: string;
  url: string;
  difficulty: string;
  subject: string;
  minutes: number;
};
export type View = {
  analytics?: Awaited<ReturnType<typeof import("../api/analytics").analytics>>;
  today: string;
  timeZone: string;
  revision: number;
  reviewCount: number;
  progressToken: string;
  token?: string;
  schedule: null | {
    start: string;
    paused: string | null;
    finish: string;
    undo: string | null;
    sundays: string[];
    gaps: { type: string; date: string; end: string; reason?: string }[];
    days: {
      day: number;
      date: string;
      tasks: { id: string; date: string; completedAt: string | null }[];
    }[];
  };
};
type Command = {
  type: string;
  date?: string;
  end?: string;
  reason?: string;
  id?: string;
  confirmation?: string;
};
const format = (date: string) =>
  new Date(date + "T00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export function Study({ questions }: { questions: Question[] }) {
  const [state, set] = useState<View>(),
    [error, report] = useState(""),
    [busy, wait] = useState(false);
  const [preview, review] = useState<{ view: View; action: Command }>();
  const [selected, choose] = useState(0);
  async function request(action?: Command, token?: string) {
    if (action?.type !== "complete") window.scrollTo(0, 0);
    wait(true);
    report("");
    try {
      const path = !action
        ? overview
          ? "/analytics"
          : ""
        : token
          ? "/confirm"
          : action.type === "complete"
            ? "/complete"
            : "/preview";
      const res = await fetch("/api/auth/challenge" + path, {
        signal: AbortSignal.timeout(12000),
        ...(action
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action,
                token:
                  action.type === "complete" ? state?.progressToken : token,
                revision: state?.revision,
              }),
            }
          : {}),
      });
      const view = await res.json();
      if (!res.ok) {
        report(view.error || "Try again.");
        return;
      }
      if (path === "/preview" && action) review({ view, action });
      else {
        set(view);
        review(undefined);
        if (token) choose(0);
      }
    } catch {
      report("Unable to verify your schedule. Reload before continuing.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void request();
  }, []);
  const alert = error && (
    <p role="alert" className="p-4 rounded-xl bg-rose-100 text-rose-950">
      {error}{" "}
      <a href={location.pathname} className="underline">
        Reload
      </a>
    </p>
  );
  if (!state) return alert || <p role="status">Loading your schedule…</p>;
  const { schedule: s, today, timeZone } = state;
  const byId = new Map(questions.map((q) => [q.id, q]));
  const tasks = s?.days.flatMap((d) => d.tasks) ?? [];
  const done = tasks.filter((t) => t.completedAt);
  const next = s?.days.find((d) => d.tasks.some((t) => !t.completedAt));
  const current = s?.days.find((d) => d.date === today);
  const day =
    s?.days.find((d) => d.day === selected) ??
    (page === "calendar" || page === "dashboard" ? current : undefined) ??
    next ??
    s?.days.at(-1);
  const title = !s
    ? "Plan your first day"
    : page === "calendar"
      ? "Calendar"
      : page === "my-day"
        ? "My Day"
        : "Dashboard";
  const start = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fields = new FormData(e.currentTarget);
        request({
          type: s ? "restart" : "start",
          date: String(fields.get("date")),
          ...(s ? { confirmation: String(fields.get("confirmation")) } : {}),
        });
      }}
    >
      <label>
        Start date
        <input
          name="date"
          type="date"
          required
          min={today}
          defaultValue={today}
        />
      </label>
      {s && (
        <label>
          Archive this run and start with zero progress. Type RESTART to
          continue.
          <input
            name="confirmation"
            required
            pattern="RESTART"
            autoComplete="off"
          />
        </label>
      )}
      <button className="primary">Preview {s ? "restart" : "schedule"}</button>
    </form>
  );
  return (
    <section className="study space-y-6">
      <nav className="flex flex-wrap gap-2">
        {[
          ["dashboard", "Dashboard"],
          ["analytics", "Analytics"],
          ["my-day", "My Day"],
          ["calendar", "Calendar"],
          ["core-fundamentals", "Core Fundamentals"],
          ["mock-interviews", "Mock Interviews"],
          ["dsa", "DSA Practice"],
          ["sql", "SQL Practice"],
          ["smart-revision", "Smart Revision"],
        ].map(([url, label]) => (
          <a
            key={url}
            href={"/" + url}
            aria-current={url === page ? "page" : undefined}
          >
            {label}
          </a>
        ))}
      </nav>
      {s && !overview && <InterviewSummary key={state.revision} />}
      {page === "my-day" && (
        <a className="underline" href="/smart-revision">
          Smart Revision · {state.reviewCount} due
        </a>
      )}
      <header className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-4xl tracking-tight font-bold">
          {analysis ? "Progress analytics" : title}
        </h1>
        <a href="/account" className="text-sm underline">
          {format(today)} · {timeZone}
        </a>
      </header>
      {!s && overview && state.analytics && (
        <Suspense fallback={<p role="status">Loading analytics…</p>}>
          <Insights state={state} questions={questions} full={analysis} />
        </Suspense>
      )}
      <fieldset disabled={busy} className="space-y-5 min-w-0">
        {alert}
        {preview && preview.view.schedule ? (
          <div
            className="panel space-y-4 break-words"
            role="region"
            aria-label="Schedule preview"
          >
            <h2>Review {preview.action.type}</h2>
            <p>
              {preview.action.date && format(preview.action.date)}{" "}
              {preview.action.end && " through " + format(preview.action.end)}{" "}
              {preview.action.reason}
            </p>
            {preview.action.type === "restart" && (
              <p>
                Your existing progress will be archived. The new challenge
                starts at zero.
              </p>
            )}
            <p>
              Expected finish {s && format(s.finish) + " → "}
              <strong>{format(preview.view.schedule.finish)}</strong>
            </p>
            {preview.view.schedule.paused && (
              <p>Projected if you resume tomorrow.</p>
            )}
            {preview.view.schedule.days
              .filter((d) => d.date !== s?.days[d.day - 1].date)
              .slice(0, 3)
              .map((d) => (
                <p key={d.day}>
                  Day {d.day} · {format(d.date)} ·{" "}
                  {d.tasks.filter((t) => !t.completedAt).length} questions
                  remaining
                </p>
              ))}
            <p>
              90 study days · 424 questions. Completed work stays in your
              history.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                className="primary"
                onClick={() => request(preview.action, preview.view.token)}
              >
                Confirm {preview.action.type}
              </button>
              <button
                onClick={() => {
                  review(undefined);
                  report("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : !s ? (
          <div className="panel max-w-xl space-y-4">
            <CalendarDays />
            <h2>90 days of DSA and SQL</h2>
            <p>
              Choose today or a future date. Each day includes four or five
              questions. Set your study time zone in{" "}
              <a className="underline" href="/account">
                Account
              </a>
              .
            </p>
            {start}
          </div>
        ) : (
          <>
            <div className="rounded-3xl bg-[#103c35] text-white p-6 sm:p-9 grid sm:grid-cols-2 gap-6">
              <div>
                <p className="text-[#dbfa86] font-semibold">
                  {s.paused
                    ? "Paused"
                    : !next
                      ? "Complete"
                      : today < s.start
                        ? "Upcoming"
                        : current
                          ? "Today · Day " + current.day
                          : "No study day today"}
                </p>
                <p className="text-3xl font-bold mt-2">
                  {done.length} / {tasks.length} solved
                </p>
                <p className="mt-2">
                  {((100 * done.length) / tasks.length).toFixed(1)}% complete ·{" "}
                  {tasks.length - done.length} left
                </p>
              </div>
              <div className="sm:text-right">
                <p>Expected finish</p>
                <p className="text-xl font-semibold my-2">{format(s.finish)}</p>
                {s.paused
                  ? "If you resume tomorrow"
                  : "Start · " + format(s.start)}
              </div>
              {overview && (
                <div className="sm:col-span-2">
                  <div className="rounded-full h-2 bg-white/20 overflow-hidden">
                    <div
                      className="bg-[#dbfa86] h-full rounded-full"
                      style={{
                        width: (100 * done.length) / tasks.length + "%",
                      }}
                    />
                  </div>
                  {!analysis && (
                    <div className="flex flex-wrap mt-5 gap-3 items-center justify-between">
                      <span>
                        {current && !s.paused
                          ? "Today · " +
                            current.tasks.filter((t) => !t.completedAt).length +
                            " questions remaining"
                          : "View your preparation plan"}
                      </span>
                      <a
                        href={current && !s.paused ? "#tasks" : "/calendar"}
                        className="rounded-full px-5 py-2 bg-[#dbfa86] text-[#103c35] font-semibold"
                      >
                        {current && !s.paused
                          ? "Open tasks ↓"
                          : "Open calendar ↗"}
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>

            {overview && state.analytics && (
              <Suspense fallback={<p role="status">Loading analytics…</p>}>
                <Insights state={state} questions={questions} full={analysis} />
              </Suspense>
            )}
            {page === "dashboard" && <InterviewSummary key={state.revision} />}
            {page === "calendar" && (
              <div className="panel space-y-4 break-words">
                <h2>Study dates</h2>
                {day && (
                  <Month schedule={s} selected={day.date} choose={choose} />
                )}
                <label>
                  View day
                  <select
                    value={day?.day}
                    onChange={(e) => choose(Number(e.target.value))}
                  >
                    {s.days.map((d) => (
                      <option key={d.day} value={d.day}>
                        Day {d.day} · {format(d.date)}{" "}
                        {d.tasks.every((t) => t.completedAt) ? "✓" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <details>
                  <summary>
                    Sunday mock reservations ({s.sundays.length})
                  </summary>
                  <p>
                    <a className="underline" href="/mock-interviews#sundays">
                      View Sunday sets
                    </a>{" "}
                    · Optional during breaks.
                  </p>
                  <p>{s.sundays.map(format).join(" · ")}</p>
                </details>
                {s.gaps.map((g, i) => (
                  <p key={i} className="break-words">
                    {g.type} · {format(g.date)}{" "}
                    {g.end !== g.date && " – " + format(g.end)} {g.reason}
                  </p>
                ))}
              </div>
            )}
            {!analysis && day && (
              <div className="panel space-y-4 break-words">
                <h2 id="tasks" tabIndex={-1}>
                  {page === "dashboard" && day === current
                    ? "Today · "
                    : day === next
                      ? "Next unfinished · "
                      : ""}
                  Day {day.day} of 90
                </h2>
                <p>
                  {format(day.date)} ·{" "}
                  {day.tasks.reduce(
                    (n, t) => n + (t.completedAt ? 0 : byId.get(t.id)!.minutes),
                    0,
                  )}{" "}
                  min remaining
                </p>
                {day.date > today && <p>Available on the scheduled date.</p>}
                {day !== next && next && (
                  <button onClick={() => choose(next.day)}>
                    Go to unfinished day {next.day}
                  </button>
                )}
                {day.tasks.map((t) => {
                  const q = byId.get(t.id)!;
                  return (
                    <article
                      key={t.id}
                      className="border-t pt-4 flex items-center flex-wrap gap-4"
                    >
                      <div className="flex-1 min-w-[10rem]">
                        <p className="text-sm mb-2">
                          {q.subject} · {q.minutes} min{" "}
                          <span className={q.difficulty}>{q.difficulty}</span>
                        </p>
                        <a
                          className="font-semibold hover:underline"
                          href={q.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {q.title}{" "}
                          <ArrowUpRight className="inline" size={16} />
                        </a>
                      </div>
                      {t.completedAt ? (
                        <span className="text-sm">
                          <CheckCircle2 className="inline" size={18} /> Solved{" "}
                          {new Date(t.completedAt).toLocaleString("en-GB", {
                            timeZone,
                          })}
                          <br />
                          Assigned {format(t.date)}
                        </span>
                      ) : (
                        !s.paused &&
                        day === next &&
                        day.date <= today && (
                          <button
                            onClick={() =>
                              request({ type: "complete", id: t.id })
                            }
                          >
                            Mark solved
                          </button>
                        )
                      )}
                    </article>
                  );
                })}
                {day.tasks.some((t) => !t.completedAt) && !s.paused && (
                  <form
                    className="border-t pt-4"
                    key={day.date}
                    onSubmit={(e) => {
                      e.preventDefault();
                      request({
                        type: "skip",
                        date: day.date,
                        reason: String(
                          new FormData(e.currentTarget).get("reason"),
                        ),
                      });
                    }}
                  >
                    <label>
                      Skip day {day.day}
                      <input
                        name="reason"
                        placeholder="Optional reason"
                        maxLength={200}
                      />
                    </label>
                    <button>Preview skip</button>
                  </form>
                )}
              </div>
            )}
            {!analysis && (
              <div className="panel space-y-5">
                <h2>Manage challenge</h2>
                <div className="flex gap-3 flex-wrap">
                  {next && (
                    <button
                      onClick={() =>
                        request({ type: s.paused ? "resume" : "pause" })
                      }
                    >
                      {s.paused ? "Resume" : "Pause"}
                    </button>
                  )}
                  {s.undo && (
                    <button onClick={() => request({ type: "undo" })}>
                      Undo skip · {format(s.undo)}
                    </button>
                  )}
                </div>
                {next && !s.paused && (
                  <details>
                    <summary>Plan a break</summary>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        request({
                          type: "break",
                          date: String(f.get("date")),
                          end: String(f.get("end")),
                        });
                      }}
                    >
                      <label>
                        From
                        <input type="date" required name="date" min={today} />
                      </label>
                      <label>
                        Through
                        <input type="date" required name="end" min={today} />
                      </label>
                      <button>Preview break</button>
                    </form>
                  </details>
                )}
                <details>
                  <summary>Restart challenge</summary>
                  {start}
                </details>
              </div>
            )}
          </>
        )}
      </fieldset>
    </section>
  );
}

function Month({
  schedule,
  selected,
  choose,
}: {
  schedule: NonNullable<View["schedule"]>;
  selected: string;
  choose: (day: number) => void;
}) {
  const month = selected.slice(0, 7);
  const first = new Date(month + "-01T00:00Z");
  const end = new Date(first);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  const previous = schedule.days.filter((d) => d.date < month + "-01").at(-1);
  const next = schedule.days.find((d) => d.date > month + "-31");
  return (
    <div>
      <div className="flex items-center justify-between gap-1 mb-4">
        <button
          aria-label="Previous study month"
          disabled={!previous}
          onClick={() => previous && choose(previous.day)}
        >
          ←
        </button>
        <strong>
          {first.toLocaleDateString("en-GB", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </strong>
        <button
          aria-label="Next study month"
          disabled={!next}
          onClick={() => next && choose(next.day)}
        >
          →
        </button>
      </div>
      <div className="dates grid grid-cols-7 gap-1 text-center text-xs">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d} className="pb-2">
            {d}
          </span>
        ))}
        {Array.from({ length: end.getUTCDate() }, (_, i) => {
          const date = month + "-" + String(i + 1).padStart(2, "0");
          const slot = schedule.days.find((d) => d.date === date);
          const sunday = schedule.sundays.includes(date);
          return (
            <button
              key={date}
              style={{
                gridColumnStart:
                  i === 0 ? ((first.getUTCDay() + 6) % 7) + 1 : undefined,
              }}
              disabled={!slot}
              aria-pressed={selected === date}
              aria-label={
                format(date) +
                (slot ? " Day " + slot.day : "") +
                (sunday ? " Mock reserved" : "")
              }
              onClick={() => slot && choose(slot.day)}
            >
              {i + 1}
              {sunday && <span className="text-amber-500"> •</span>}
              <span className="block text-xs font-normal">
                {slot
                  ? slot.tasks.every((t) => t.completedAt)
                    ? "✓"
                    : "D" + slot.day
                  : "–"}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-xs mt-3">
        D = study day · ✓ solved · <span className="text-amber-500">●</span>{" "}
        Sunday reservation
      </p>
    </div>
  );
}
