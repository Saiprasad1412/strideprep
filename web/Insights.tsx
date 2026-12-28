import { useState } from "react";
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Flame, ChartColumn, ArrowUpRight } from "lucide-react";
import type { View, Question } from "./StudyPages";
const units = (n: number, label: string) =>
  n + " " + label + (n === 1 ? "" : "s");
const panel = "panel space-y-4";
const grid = "grid gap-4 lg:grid-cols-2";
function Meter({
  name,
  done,
  total,
}: {
  name: string;
  done: number;
  total: number;
}) {
  return (
    <div>
      <div className="flex justify-between gap-2">
        <span>{name}</span>
        <strong>
          {done} / {total}
        </strong>
      </div>
      <progress
        aria-label={name}
        className="coverage"
        value={done}
        max={total}
      />
    </div>
  );
}
export default function Insights({
  state,
  questions,
  full,
}: {
  state: View;
  questions: Question[];
  full: boolean;
}) {
  const [weekly, toggle] = useState(false);
  const a = state.analytics!;
  const days = state.schedule?.days ?? [];
  const tasks = days.flatMap((d) => d.tasks);
  const solved = new Set(tasks.filter((t) => t.completedAt).map((t) => t.id));
  const estimates = new Map(questions.map((q) => [q.id, q.minutes]));
  const planned = tasks.filter((t) => t.date <= state.today);
  const series = weekly
    ? Array.from({ length: 12 }, (_, i) => {
        const week = a.days.slice(i * 7, i * 7 + 7);
        return {
          date: week[0].date + " – " + week[6].date,
          count: week.reduce((n, d) => n + d.count, 0),
        };
      })
    : a.days.slice(-14);
  const recent = a.days.slice(-7).reduce((n, d) => n + d.count, 0);
  const [selected, select] = useState("");
  const cell = a.days.find((d) => d.date === selected) ?? a.days[83];
  return (
    <div className="space-y-4 tabular-nums text-sm">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="panel">
          <p className="flex gap-2 items-center">
            <Flame size={18} />
            Current streak
          </p>
          <strong className="block text-3xl mt-2">
            {units(a.current, "day")}
          </strong>
          Best · {units(a.longest, "day")}
        </div>
        <a className="panel" href="/calendar">
          <p>Challenge days complete</p>
          <strong className="block text-3xl mt-2">
            {days.filter((d) => d.tasks.every((t) => t.completedAt)).length} /
            90
          </strong>
          {days.length
            ? planned.filter((t) => t.completedAt).length +
              " of " +
              planned.length +
              " assigned through today solved"
            : "No schedule yet"}
        </a>
        <a className="panel" href="/smart-revision">
          <p>Smart Revision ↗</p>
          <strong className="block text-3xl mt-2">
            {state.reviewCount} due
          </strong>
          {a.overdue} overdue · {units(a.reviewed, "review")} in 7 days
        </a>
      </div>
      <div className={grid}>
        <div className={panel}>
          <h2>Challenge coverage</h2>
          {["DSA", "SQL", "Easy", "Medium", "Hard"].map((name) => {
            const group = questions.filter(
              (q) => q.subject === name || q.difficulty === name,
            );
            return (
              <Meter
                key={name}
                name={name}
                done={group.filter((q) => solved.has(q.id)).length}
                total={group.length}
              />
            );
          })}
          <p>
            {days.length
              ? questions.reduce(
                  (n, q) => n + (solved.has(q.id) ? 0 : q.minutes),
                  0,
                ) + " estimated minutes left in this run"
              : "Start a challenge to track coverage."}
          </p>
        </div>
        <div className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex gap-2 items-center">
              <ChartColumn />
              Activity
            </h2>
            <button type="button" onClick={() => toggle(!weekly)}>
              {weekly ? "Show daily" : "Show weekly"}
            </button>
          </div>
          <p>
            <strong>{units(recent, "action")} in 7 days</strong> ·{" "}
            {state.timeZone}
          </p>
          {series.some((d) => d.count) ? (
            <>
              <div className="h-44 min-w-0" dir="ltr">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={series} margin={{ right: 12 }}>
                    <CartesianGrid
                      vertical={false}
                      stroke="currentColor"
                      strokeOpacity={0.12}
                    />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(v) => v.slice(5, 10)}
                      fontSize={11}
                      stroke="currentColor"
                      minTickGap={16}
                    />
                    <YAxis
                      width={32}
                      allowDecimals={false}
                      stroke="currentColor"
                      fontSize={11}
                    />
                    <Tooltip
                      cursor={{ fill: "#80808020" }}
                      contentStyle={{
                        background: "#103c35",
                        color: "white",
                        borderRadius: 12,
                      }}
                      itemStyle={{ color: "#dbfa86" }}
                    />
                    <Bar
                      name="Actions"
                      dataKey="count"
                      fill="#10a580"
                      radius={[5, 5, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <details>
                <summary>
                  {weekly
                    ? "12 weeks ending today · week starts shown"
                    : "Last 14 days"}{" "}
                  · exact counts
                </summary>
                {series.map((d) => (
                  <p key={d.date}>
                    {d.date} · {d.count}
                  </p>
                ))}
              </details>
            </>
          ) : (
            <p>
              {a.longest
                ? "No activity in this window."
                : "No activity yet. Try a question or finish a lesson."}
            </p>
          )}
          <p>
            Each attempt, review, completed lesson or submitted mock counts once
            across runs. Streaks count consecutive local dates ending today or
            yesterday.
          </p>
          {!full && (
            <a
              className="inline-flex gap-1 font-bold underline"
              href="/analytics"
            >
              Explore analytics <ArrowUpRight size={17} />
            </a>
          )}
        </div>
      </div>
      {full && (
        <>
          {days.length > 0 && (
            <section className={panel}>
              <h2>Workload · last seven dates</h2>
              <p>
                Current schedule by assigned date. Completed minutes use
                question estimates, including work finished later.
              </p>
              <div className="grid gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {a.days.slice(-7).map(({ date }) => {
                  const assigned = tasks.filter((t) => t.date === date);
                  const complete = assigned.filter((t) => t.completedAt);
                  const minutes = (list: typeof tasks) =>
                    list.reduce((n, t) => n + estimates.get(t.id)!, 0);
                  return (
                    <div
                      key={date}
                      className="rounded-xl bg-emerald-900/5 dark:bg-white/5 p-3"
                    >
                      <time>{date}</time>
                      {assigned.length ? (
                        <>
                          <strong className="block my-1">
                            {complete.length} / {assigned.length} solved
                          </strong>
                          {minutes(complete)} / {minutes(assigned)} min
                        </>
                      ) : (
                        <p>No tasks</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          <div className={grid}>
            <div className={panel}>
              <h2>Activity map</h2>
              <p>12 weeks · read down each column, oldest first</p>
              <div
                className="grid grid-flow-col grid-rows-7 gap-1"
                style={{ gridTemplateRows: "repeat(7,auto)" }}
                aria-hidden="true"
              >
                {a.days.map((d) => (
                  <span
                    className="aspect-square rounded-sm border"
                    onMouseEnter={() => select(d.date)}
                    title={d.date + " · " + d.count}
                    key={d.date}
                    style={{
                      background:
                        d.count >= 5
                          ? "#08765c"
                          : d.count >= 2
                            ? "#31bb92"
                            : d.count
                              ? "#abebcb"
                              : "#80808018",
                    }}
                  />
                ))}
              </div>
              <p>Empty 0 · pale 1 · mint 2–4 · deep green 5+</p>
              <label>
                Inspect date
                <select
                  value={cell.date}
                  onChange={(e) => select(e.target.value)}
                >
                  {a.days.map((d) => (
                    <option key={d.date} value={d.date}>
                      {d.date} · {units(d.count, "action")}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className={panel}>
              <h2>Lesson progress</h2>
              {a.subjects.map((s) => (
                <Meter key={s.name} {...s} />
              ))}
              <a className="underline" href="/core-fundamentals">
                Continue lessons
              </a>
            </div>
            <div className={panel}>
              <h2>Mock interviews</h2>
              {a.mocks ? (
                <>
                  <p>{a.mocks} completed including retakes</p>
                  <h3 className="font-bold">Objective answers</h3>
                  <p>
                    {a.total
                      ? a.correct + " / " + a.total + " correct"
                      : "No objective questions"}
                  </p>
                  <h3 className="font-bold">Written self-ratings</h3>
                  <p>
                    {a.ratings.some((r) => r.count)
                      ? a.ratings.map((r) => r.name + " " + r.count).join(" · ")
                      : "No self-ratings yet"}
                  </p>
                </>
              ) : (
                <p>No completed interviews yet.</p>
              )}
              <a
                href={a.mocks ? "/mock-results" : "/mock-interviews"}
                className="underline"
              >
                {a.mocks ? "Compare scorecards" : "Choose a mock"}
              </a>
            </div>
            <div className={panel}>
              <h2>Upcoming revision</h2>
              <p>Current due dates · {a.overdue} earlier cards overdue</p>
              {a.upcoming.some((d) => d.count) ? (
                a.upcoming.map((d) => (
                  <p key={d.date}>
                    {d.date} · {d.count} due
                  </p>
                ))
              ) : (
                <p>No cards scheduled in the next seven days.</p>
              )}
              <a className="underline" href="/smart-revision">
                Open queue
              </a>
            </div>
          </div>
          <section className={panel}>
            <h2>Topic signals</h2>
            <p>
              Latest attempt or review per question across runs. Strength counts
              Good, Easy or Solved with confidence 4–5. Focus counts Again,
              Hard, Needs Revision or confidence 1–2. Other outcomes are
              neutral.
            </p>
            {a.topics.length ? (
              <div className={grid}>
                {(["strong", "weak"] as const).map((key) => (
                  <div key={key}>
                    <h3 className="font-bold mb-2">
                      {key === "strong" ? "Strengths" : "Focus areas"}
                    </h3>
                    {a.topics.some((t) => t[key])
                      ? a.topics
                          .filter((t) => t[key])
                          .sort((x, y) => y[key] - x[key])
                          .map((t) => (
                            <p className="py-2 border-t" key={t.name}>
                              {t.name} · {t[key]}
                            </p>
                          ))
                      : "No matching evidence yet."}
                  </div>
                ))}
              </div>
            ) : (
              <p>No qualifying attempts or reviews yet.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
