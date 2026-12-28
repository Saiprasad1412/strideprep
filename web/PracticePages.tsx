import { useEffect, useState } from "react";
import { page } from "./AccountPages";
import { Bookmark, ArrowUpRight } from "lucide-react";

export const routes: Record<string, string> = {
  dsa: "DSA Practice",
  sql: "SQL Practice",
  bookmarks: "Bookmarks",
  "mistake-notebook": "Mistake Notebook",
  "smart-revision": "Smart Revision",
  flashcards: "Flashcards",
};
const states = ["Not Started", "In Progress", "Solved", "Needs Revision"];
type Question = {
  id: string;
  title: string;
  subject: string;
  concept: string;
  difficulty: string;
  minutes: number;
  extension: string;
  url: string;
};
type Item = {
  id: string;
  state: string;
  notes: string;
  mistake: string;
  bookmark: boolean;
  confidence: number | null;
  due: string | null;
  prompt: string | null;
  answer: string | null;
  events: {
    revision: number;
    at: string;
    state: string;
    confidence: number;
    rating: string;
    nextDue: string;
  }[];
};
type View = {
  today: string;
  timeZone: string;
  items: Item[];
  revision: number;
  token: string;
  eligible: string[];
  daily: number;
  used: number;
  intervals: number[];
  week: string[];
  weak: [string, number][];
};
type Save = (action: object) => void;
const endpoint = "/api/auth/challenge/practice";
function due(v: View) {
  return v.items
    .filter((i) => i.due && i.due <= v.today)
    .sort((a, b) => a.due!.localeCompare(b.due!));
}
function CardForm({ item, save }: { item?: Item; save: Save }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        save({
          type: "card",
          id: item?.id,
          prompt: f.get("prompt"),
          answer: f.get("answer"),
        });
      }}
    >
      <label>
        Concept prompt
        <textarea
          name="prompt"
          required
          maxLength={400}
          defaultValue={item?.prompt ?? ""}
          placeholder="When can a sliding window shrink?"
        />
      </label>
      <label>
        Your answer
        <textarea
          name="answer"
          required
          maxLength={2000}
          defaultValue={item?.answer ?? ""}
          placeholder="Explain in your own words"
        />
      </label>
      <button className="primary">
        {item ? "Update card" : "Create card"}
      </button>
    </form>
  );
}
function QuestionEditor({
  q,
  item,
  eligible,
  save,
}: {
  q: Question;
  item?: Item;
  eligible: boolean;
  save: Save;
}) {
  const id = q.id;
  return (
    <div className="space-y-4">
      <p className="text-sm">
        {eligible
          ? "Due in My Day. Recording Solved also completes this challenge task."
          : "Practice only. Attempts never complete future tasks or undo challenge progress."}{" "}
        Needs Revision queues a review today.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          save({
            type: "attempt",
            id,
            state: f.get("state"),
            confidence: Number(f.get("confidence")),
          });
        }}
      >
        <label>
          Practice status
          <select name="state" defaultValue={item?.state}>
            {states.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Confidence
          <select
            name="confidence"
            required
            defaultValue={item?.confidence ?? ""}
          >
            <option value="" disabled>
              Rate 1–5
            </option>
            {["1 · Low", "2", "3", "4", "5 · High"].map((s, i) => (
              <option key={s} value={i + 1}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <button className="primary">Record attempt</button>
      </form>
      <form
        className="border-t pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          save({
            type: "details",
            id,
            notes: f.get("notes"),
            mistake: f.get("mistake"),
            bookmark: f.has("bookmark"),
          });
        }}
      >
        <label>
          Personal notes
          <textarea name="notes" maxLength={2000} defaultValue={item?.notes} />
        </label>
        <label>
          Mistake notebook
          <textarea
            name="mistake"
            maxLength={1000}
            defaultValue={item?.mistake}
            placeholder="What went wrong? Clear to remove."
          />
        </label>
        <div>
          <label className="!flex items-center mb-3">
            <input
              className="!h-5 !w-5"
              type="checkbox"
              name="bookmark"
              defaultChecked={item?.bookmark}
            />
            Bookmark
          </label>
          <button>Save details</button>
        </div>
      </form>
    </div>
  );
}
function Plan({ v, save }: { v: View; save: Save }) {
  const queue = due(v);
  return (
    <div className="panel space-y-4">
      <h2>
        {queue.length} due · {queue.filter((i) => i.due! < v.today).length}{" "}
        overdue
      </h2>
      <p>
        {v.used} of {v.daily} reviews today. Oldest first. Unfinished items stay
        in the queue.
      </p>
      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
        {v.week.map((d, i) => (
          <div
            key={d}
            className="bg-emerald-500/10 text-center rounded-xl p-2 text-sm"
          >
            {i ? d.slice(5) : "Today"}
            <strong className="block text-xl">
              {i ? v.items.filter((x) => x.due === d).length : queue.length}
            </strong>
          </div>
        ))}
      </div>
      <details>
        <summary>Review settings · {v.intervals.join(" / ")} days</summary>
        <p>
          Again resets to tomorrow. Hard steps back, Good advances one step and
          Easy advances two. New intervals apply to future scheduling.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            save({
              type: "settings",
              daily: Number(f.get("daily")),
              intervals: f.getAll("step").map(Number),
            });
          }}
        >
          <label>
            Daily limit
            <input
              type="number"
              name="daily"
              required
              min={1}
              max={50}
              defaultValue={v.daily}
            />
          </label>
          {v.intervals.map((n, i) => (
            <label className="!basis-20" key={i}>
              Step {i + 1}
              <input
                type="number"
                name="step"
                min={1}
                max={365}
                required
                defaultValue={n}
              />
            </label>
          ))}
          <button>Save settings</button>
        </form>
      </details>
      <h3 className="font-bold">Weak topics · last 30 days</h3>
      <p className="text-sm">
        Questions whose latest entry was Again, Hard, Needs Revision or
        confidence 1–2.
      </p>
      <div className="flex flex-wrap gap-2">
        {v.weak.length
          ? v.weak.map(([name, n]) => (
              <span key={name} className="border rounded-xl p-2">
                {name} × {n}
              </span>
            ))
          : "No recent weak signals."}
      </div>
    </div>
  );
}
export function Practice({ questions }: { questions: Question[] }) {
  const [v, set] = useState<View>(),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [message, tell] = useState("");
  const [search, query] = useState(""),
    [topic, choose] = useState(""),
    [level, filter] = useState(""),
    [state, status] = useState(""),
    [limit, more] = useState(15);
  async function load(action?: object) {
    wait(true);
    fail("");
    tell("");
    try {
      const res = await fetch(endpoint, {
        signal: AbortSignal.timeout(12000),
        ...(action
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action,
                token: v?.token,
                revision: v?.revision,
              }),
            }
          : {}),
      });
      const data = await res.json();
      if (!res.ok) {
        fail(data.error || "Could not save.");
        return;
      }
      set(data);
      if (action) tell("Saved");
    } catch {
      fail("Could not confirm changes. Reload to check.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  const alert = error && (
    <p role="alert" className="bg-rose-100 text-rose-950 p-3 rounded-xl">
      {error}{" "}
      <a className="underline" href={location.pathname}>
        Reload
      </a>
    </p>
  );
  if (!v) return alert || <p role="status">Loading your practice…</p>;
  const cards = page === "flashcards",
    review = page === "smart-revision";
  const items = new Map(v.items.map((i) => [i.id, i]));
  const byId = new Map(questions.map((q) => [q.id, q]));
  const pool = questions.filter((q) =>
    page === "bookmarks"
      ? items.get(q.id)?.bookmark
      : page === "mistake-notebook"
        ? items.get(q.id)?.mistake
        : q.subject === page.toUpperCase(),
  );
  const ids = review
    ? due(v).map((i) => i.id)
    : cards
      ? v.items.filter((i) => i.prompt).map((i) => i.id)
      : pool
          .filter(
            (q) =>
              (!topic || topic === q.concept) &&
              (!level || q.difficulty === level) &&
              (!state ||
                (state === "My Day" && v.eligible.includes(q.id)) ||
                state === (items.get(q.id)?.state ?? states[0])) &&
              [q.title, q.concept, q.id, items.get(q.id)?.mistake]
                .join(" ")
                .toLowerCase()
                .includes(search.trim().toLowerCase()),
          )
          .map((q) => q.id);
  return (
    <section className="study practice space-y-5">
      <nav className="flex flex-wrap gap-2">
        {Object.entries(routes).map(([path, title]) => (
          <a
            key={path}
            href={"/" + path}
            aria-current={path === page ? "page" : undefined}
          >
            {title}
          </a>
        ))}
      </nav>
      <div className="flex flex-wrap gap-3 justify-between items-center">
        <h1 className="text-4xl font-bold tracking-tight">{routes[page]}</h1>
        <span>
          {v.today} · {v.timeZone} ·{" "}
          <a href="/my-day" className="underline">
            My Day
          </a>
        </span>
      </div>
      {(error || busy || message) && (
        <div
          className="sticky top-2 z-10 w-fit bg-emerald-900 text-white rounded-xl px-4 py-2"
          role="status"
        >
          {alert || (busy ? "Saving…" : message)}
        </div>
      )}
      <fieldset disabled={busy} className="space-y-4 min-w-0">
        {review ? (
          <Plan v={v} save={load} />
        ) : cards ? (
          <div className="panel">
            <h2>Write a concept card</h2>
            <p>
              Use your own words. New cards are due today in Smart Revision.
            </p>
            <CardForm key={v.revision} save={load} />
          </div>
        ) : (
          <div className="panel space-y-3">
            <h2>
              {pool.filter((q) => items.get(q.id)?.state === "Solved").length} /{" "}
              {pool.length} solved in practice
            </h2>
            <div className="flex flex-wrap gap-3">
              <label>
                Search
                <input
                  value={search}
                  onChange={(e) => query(e.target.value)}
                  placeholder="Title, topic or mistake"
                />
              </label>
              <label>
                Topic
                <select value={topic} onChange={(e) => choose(e.target.value)}>
                  <option value="">All topics</option>
                  {[...new Set(pool.map((q) => q.concept))].sort().map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Difficulty
                <select value={level} onChange={(e) => filter(e.target.value)}>
                  <option value="">All difficulties</option>
                  {["Easy", "Medium", "Hard"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Status
                <select value={state} onChange={(e) => status(e.target.value)}>
                  <option value="">All statuses</option>
                  <option value="My Day">Due in My Day</option>
                  {states.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            <p>
              {ids.length} matches · Only eligible My Day solves count toward
              the challenge.
            </p>
          </div>
        )}
        {!ids.length && (
          <p className="panel">
            {review
              ? "All caught up. Solve a question or create a flashcard to schedule more reviews."
              : cards
                ? "Your first card will appear here."
                : "No matching questions. Try another filter or save details in DSA or SQL Practice."}
          </p>
        )}
        {review && v.used >= v.daily && (
          <p>Daily limit reached. Return tomorrow or adjust your limit.</p>
        )}
        {ids.slice(0, limit).map((id) => {
          const q = byId.get(id),
            item = items.get(id);
          return (
            <article
              key={id}
              className="panel space-y-3 [overflow-wrap:anywhere]"
            >
              <div className="flex flex-wrap items-center gap-3 text-sm">
                {q ? (
                  <>
                    <span className={q.difficulty}>{q.difficulty}</span>
                    {q.subject} · {q.concept} · {q.minutes} min
                    <strong>{item?.state ?? states[0]}</strong>
                    {item?.bookmark && (
                      <Bookmark
                        size={16}
                        fill="currentColor"
                        aria-label="Bookmarked"
                      />
                    )}
                    {v.eligible.includes(id) && (
                      <a href="/my-day" className="underline">
                        Due in My Day
                      </a>
                    )}
                  </>
                ) : id.startsWith("mock-") ? (
                  "Mock interview"
                ) : (
                  "Concept card"
                )}
                {item?.due && (
                  <span className="ml-auto font-semibold">
                    {item.due < v.today ? "Overdue" : "Review"} · {item.due}
                  </span>
                )}
              </div>
              <h2>
                {q ? (
                  <a
                    href={q.url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline"
                  >
                    {q.title} <ArrowUpRight className="inline" size={18} />
                  </a>
                ) : (
                  item?.prompt
                )}
              </h2>
              {q?.extension && <p>Extension · {q.extension}</p>}
              {item?.mistake && !review && (
                <p className="whitespace-pre-wrap">Mistake · {item.mistake}</p>
              )}
              {review || cards ? (
                <details>
                  <summary>
                    {q ? "Recall approach and rate" : "Reveal answer"}
                  </summary>
                  <p className="whitespace-pre-wrap">
                    {q
                      ? [item?.notes, item?.mistake]
                          .filter(Boolean)
                          .join("\n") ||
                        "Try the linked question, then rate your recall."
                      : item?.answer}
                  </p>
                  {review && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {["Again", "Hard", "Good", "Easy"].map((rating) => (
                        <button
                          key={rating}
                          disabled={v.used >= v.daily}
                          onClick={() => load({ type: "review", id, rating })}
                        >
                          {rating}
                        </button>
                      ))}
                    </div>
                  )}
                </details>
              ) : null}
              {!review && !id.startsWith("mock-") && (
                <details>
                  <summary>{cards ? "Edit card" : "Practice & notes"}</summary>
                  {cards ? (
                    <CardForm item={item} save={load} />
                  ) : (
                    <QuestionEditor
                      q={q!}
                      item={item}
                      eligible={v.eligible.includes(id)}
                      save={load}
                    />
                  )}
                </details>
              )}
              {!!item?.events.length && (
                <details>
                  <summary>History · {item.events.length}</summary>
                  {item.events.map((e) => (
                    <p key={e.revision} className="text-sm py-2 border-t">
                      {new Date(e.at).toLocaleString("en-GB", {
                        timeZone: v.timeZone,
                      })}{" "}
                      · {e.rating || e.state}{" "}
                      {e.confidence && "· Confidence " + e.confidence + "/5"}{" "}
                      {e.nextDue && "· Review " + e.nextDue.slice(0, 10)}
                    </p>
                  ))}
                </details>
              )}
            </article>
          );
        })}
        {ids.length > limit && (
          <button onClick={() => more(limit + 15)}>Show more</button>
        )}
      </fieldset>
    </section>
  );
}
