import { lessons, themes } from "./lessons.js";
export const course = lessons.map((l, i) => ({ ...l, id: "v1-" + i }));
const hr = course.filter((l) => l.topic === "HR");
function check(
  topic: string,
  prompt: string,
  key: string,
  why: string,
  options?: string[],
) {
  return {
    topic,
    prompt,
    allowed: key.split("|"),
    why,
    options,
    rubric: "",
    kind: options ? "Choice" : /^\d+$/.test(key) ? "Number" : "Short text",
  };
}
function explain(topic: string, prompt: string, why: string, rubric: string) {
  return {
    ...check(topic, prompt, "", why),
    allowed: [],
    kind: "Self-assessment",
    rubric,
  };
}
const d = (p: string, k: string, w: string) => check("DSA", p, k, w);
const s = (p: string, k: string, w: string) => check("SQL", p, k, w);
const coding = (p: string, w: string) =>
  explain(
    "DSA",
    p + " Give pseudocode, a boundary test and complexity.",
    w,
    "Trace a concrete input, justify the invariant and account for time and extra space.",
  );
const query = (p: string, w: string) =>
  explain(
    "SQL",
    p + " Write SQL and predict a corner case.",
    w,
    "Check the output grain, join or filter semantics and a NULL, tie or empty case.",
  );
const sets = [
  [
    "First impressions",
    "Technical",
    d(
      "How many distinct pairs of indices i < j in [2,2,3] sum to 5?",
      "2",
      "Each 2 pairs with the last element. A set of values would lose multiplicity.",
    ),
    check(
      "OOP",
      "In Java, b = a copies what when a refers to an object?",
      "Reference",
      "Both variables now reach the same object. Reassignment only changes one variable.",
      ["Object fields", "Reference", "Class definition"],
    ),
    explain(
      "OOP",
      "Model an account that rejects negative deposits. Where should validation live?",
      "Keep balance private. A deposit method checks the amount before changing state, including for callers outside the UI.",
      "Name the invariant, prevent direct writes and show a rejected call.",
    ),
  ],
  [
    "First occurrence",
    "Coding",
    d(
      "Give the zero-based first index of 6 in [1,3,6,6,9].",
      "2",
      "Indices 2 and 3 match. A first-match search must continue left on equality.",
    ),
    coding(
      "Find the first index of a target in sorted data in logarithmic time, returning -1 if absent.",
      "Maintain [lo,hi) with hi initially n. If a[mid] < target move lo to mid+1, else hi to mid. Check lo < n and equality at exit. Empty input returns -1. O(log n) time, O(1) space.",
    ),
  ],
  [
    "Counting customers",
    "SQL",
    s(
      "For amounts 0, NULL, 4, what is COUNT(amount)?",
      "2",
      "COUNT(expression) skips NULL but includes zero. COUNT(*) would return 3.",
    ),
    query(
      "Given customers(id) and orders(id primary key, customer_id), count orders for each customer including zero.",
      "SELECT c.id, COUNT(o.id) FROM customers c LEFT JOIN orders o ON o.customer_id=c.id GROUP BY c.id. The unmatched row has a NULL order id, so contributes zero.",
    ),
  ],
  [
    "Boundaries",
    "Core Subjects",
    check(
      "OS",
      "Which mechanism intentionally requests a kernel service from a user program?",
      "System call",
      "A system call enters a controlled kernel entry point. A context switch need not occur.",
      ["Context switch", "Page replacement", "System call"],
    ),
    check(
      "Git",
      "Which Git area stores the proposed snapshot for a normal commit?",
      "index|staging area|the index",
      "git add updates the index. Later working tree changes stay outside that snapshot.",
    ),
    explain(
      "Git",
      "You edited a file again after staging it. How would you review exactly what a GitHub pull request will eventually contain?",
      "Compare git diff with git diff --cached, commit only intended changes, then compare the base branch to your head with a three-dot diff.",
      "Distinguish staged from unstaged changes and compare against the correct base.",
    ),
  ],
  [
    "Owning outcomes",
    "HR",
    check(
      "English",
      "Which update makes the next decision easiest?",
      "B — Export is blocked. I will test the fix and report by 3 pm",
      "B gives impact, ownership and a checkpoint without guessing a finish time.",
      [
        "A — We are nearly there",
        "B — Export is blocked. I will test the fix and report by 3 pm",
        "C — The other team broke it",
      ].map((x) => x),
    ),
    explain(
      "HR",
      "A teammate spots a mistake in your demo minutes before a review. Walk through your first response.",
      "Thank them, verify scope, flag the affected claim and offer a corrected walkthrough or a specific follow-up time.",
      "Acknowledge error, protect the audience from misinformation and commit to follow-through.",
    ),
  ],
  [
    "Windows and groups",
    "Full Placement",
    d(
      "Length of the longest substring without a repeated character in abba?",
      "2",
      "ab and ba work. Both length-three windows repeat b.",
    ),
    s(
      "Which clause filters groups after aggregation? Give one keyword.",
      "having",
      "HAVING sees group aggregates. WHERE filters input rows.",
    ),
    check(
      "DBMS",
      "Which constraint directly models a reference to another table’s key?",
      "foreign key",
      "A foreign key enforces referential integrity for non-null references.",
    ),
    coding(
      "Find the longest distinct-character window in a string.",
      "Store last indices. Move left to max(left,last[c]+1) on repeats, then update best and last. Never move backwards, as abba illustrates. Empty gives zero. Expected O(n) time and O(distinct characters) space.",
    ),
    query(
      "List user IDs with three or more events in events(user_id, id). Exclude anonymous rows.",
      "SELECT user_id FROM events WHERE user_id IS NOT NULL GROUP BY user_id HAVING COUNT(*) >= 3. Exactly three qualifies.",
    ),
  ],
  [
    "Latency budget",
    "Technical",
    check(
      "Networks",
      "Name the protocol normally used to resolve a hostname to an IP address. Use initials.",
      "DNS",
      "DNS returns resource records such as A or AAAA, often via a caching resolver.",
    ),
    d(
      "A FIFO queue receives A,B,C, removes one, adds D and removes one. Which letter leaves next?",
      "C",
      "The first two removals consume A and B, leaving C before D.",
    ),
    explain(
      "Networks",
      "A repeat HTTPS request is faster. Give two different causes and how to tell them apart.",
      "DNS caching can remove lookup time. Connection reuse can avoid TCP and TLS setup. Compare the timing breakdown for cold and warm requests.",
      "Separate lookup from connection setup and propose a controlled measurement.",
    ),
  ],
  [
    "Dependency order",
    "Coding",
    d(
      "For edges A→C, B→C, C→D, how many valid topological orders exist?",
      "2",
      "A and B may swap, but both precede C and D must be last.",
    ),
    coding(
      "Return an ordering of prerequisite tasks, or signal a cycle. Include isolated tasks.",
      "Initialize all indegrees. Queue every zero, emit and decrement outgoing neighbors, enqueuing new zeros. Fewer than V emitted means a cycle. Test a self-loop. O(V+E) including adjacency storage.",
    ),
  ],
  [
    "Leaderboards",
    "SQL",
    s(
      "Scores 90,90,80 ordered descending. What DENSE_RANK does 80 receive?",
      "2",
      "Two distinct scores exist. RANK would leave a gap and return 3.",
    ),
    query(
      "From scores(team, player, points) with non-null points, return all players at each team’s second distinct score.",
      "WITH r AS (SELECT *, DENSE_RANK() OVER (PARTITION BY team ORDER BY points DESC) AS pos FROM scores) SELECT team, player FROM r WHERE pos=2. Teams with one score disappear. Ties survive.",
    ),
  ],
  [
    "Lock ordering",
    "Core Subjects",
    check(
      "OS",
      "Two threads each hold one mutex and wait forever for the other. Name this condition.",
      "deadlock|a deadlock",
      "Each waits for a resource only the other can release. Neither progresses.",
    ),
    check(
      "DBMS",
      "Which isolation level requires committed transactions to behave like some serial order?",
      "Serializable",
      "Serializable can abort conflicting transactions, so callers should plan retries.",
      ["Read committed", "Serializable", "Read uncommitted"],
    ),
    explain(
      "DBMS",
      "Transfers sometimes deadlock when accounts are locked in opposite order. Propose a fix and a retry policy.",
      "Lock both accounts in ascending stable ID order, keep the transaction short and retry an aborted transaction as a whole with a bound.",
      "Break circular wait, preserve atomicity and distinguish confirmed aborts from uncertain outcomes.",
    ),
  ],
  [
    "Difficult conversations",
    "HR",
    check(
      "English",
      "Which opening clarifies an ambiguous request without assigning blame?",
      "C — By faster, do you mean first load or search latency?",
      "C turns a vague goal into a measurable choice the stakeholder can confirm.",
      [
        "A — That makes no sense",
        "B — I already implemented it",
        "C — By faster, do you mean first load or search latency?",
      ],
    ),
    explain(
      "HR",
      "Two leads insist their work must ship today. You can finish one. What do you say to each?",
      "Share both commitments and their impact, propose an order and a reduced scope, seek a common decision and publish the agreed dates.",
      "Make the trade-off visible, identify the decision maker and close the loop.",
    ),
  ],
  [
    "Missing records",
    "Full Placement",
    d(
      "Minimum number of coins from unlimited {1,3,4} for total 6?",
      "2",
      "3+3 beats greedy 4+1+1. No single coin equals 6.",
    ),
    s(
      "In PostgreSQL what truth value does 2 NOT IN (1,NULL) produce?",
      "unknown|null",
      "The comparison against NULL is unknown and the comparison against 1 is true for inequality. WHERE drops unknown.",
    ),
    check(
      "Git",
      "Which command creates an inverse commit on shared history?",
      "git revert|revert",
      "Revert records a compensating change and preserves collaborators’ history.",
    ),
    coding(
      "Find the fewest positive coins for a target, or -1 when impossible.",
      "Set dp[0]=0 and others to infinity. For each amount minimize dp[a-c]+1 over fitting coins. Return -1 for infinity. Test coins [2] and target 3. O(target × types) time, O(target) space.",
    ),
    query(
      "Find users(id) with no payments in payments(user_id), which may contain NULL.",
      "SELECT u.id FROM users u WHERE NOT EXISTS (SELECT 1 FROM payments p WHERE p.user_id=u.id). NULL does not match and cannot poison the outer predicate.",
    ),
  ],
  [
    "History and consistency",
    "Technical",
    check(
      "Git",
      "Which local Git log records recent branch tip movements after a mistaken reset?",
      "reflog|git reflog",
      "The reflog records local ref updates until expiry. Identify the old tip and anchor it with a branch.",
    ),
    check(
      "OOP",
      "Java calls an overridden instance method through a base reference. Which type selects the implementation?",
      "Runtime object type",
      "Dynamic dispatch uses the receiver at runtime. Overload resolution instead uses compile-time types.",
      ["Declared reference type", "Runtime object type"],
    ),
    explain(
      "OOP",
      "Why might a mutable key become unreachable in a Java HashMap after insertion?",
      "Changing fields used by hashCode can send lookup to a different bucket. Use immutable identity fields and keep equals and hashCode consistent.",
      "Trace insertion and lookup, explain the contract and propose a stable key.",
    ),
  ],
  [
    "Release panel",
    "Full Placement",
    d(
      "Shortest path cost from S to T with directed edges S→T 8, S→A 5, S→B 1, B→A 1, A→T 2?",
      "4",
      "S→B→A→T costs 1+1+2. Marking A final when first discovered would miss it.",
    ),
    s(
      "With four rows tied on timestamp, how many rows have ROW_NUMBER() = 1 in one partition?",
      "1",
      "Each row gets a unique number but the winner requires a deterministic tie breaker.",
    ),
    check(
      "Networks",
      "Which transport provides an ordered byte stream without message boundaries?",
      "TCP",
      "TCP preserves byte order. Applications must frame records explicitly.",
      ["UDP", "TCP", "ICMP"],
    ),
    coding(
      "Find shortest distances from a source in a sparse directed graph with nonnegative weights.",
      "Use Dijkstra with a min heap, relax edges from the cheapest current distance and skip stale entries. Nonnegative costs justify finalization. Unreachable vertices stay infinite. Lazy heap takes O((V+E) log(V+E)) time and O(V+E) space.",
    ),
    query(
      "Choose one latest release per app in builds(app, ts, id). Timestamps are non-null and highest unique id breaks ties.",
      "WITH b AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY app ORDER BY ts DESC,id DESC) AS n FROM builds) SELECT app,id FROM b WHERE n=1. Equal timestamps resolve to the larger id.",
    ),
  ],
] as const;
export type Question = ReturnType<typeof check>;
export const bank = sets.map(([title, mode, ...items], i) => {
  const questions: Question[] = [...items];
  if (["HR", "Full Placement", "Technical"].includes(mode))
    questions.push(
      explain(
        "English",
        themes[i] +
          ". Write a one-minute response for a nontechnical interviewer.",
        "Lead with the point, illustrate it with one concrete example and close with its impact. Replace specialist terminology with everyday language.",
        "Check for a clear opening, a specific example and a concise ending.",
      ),
    );
  if (["HR", "Full Placement"].includes(mode))
    questions.push(
      explain(
        "HR",
        hr[i].prompt,
        "Connect your answer to a real situation, describe your contribution and explain what you would change next time.",
        "Separate your own action from team effort and identify evidence of the result.",
      ),
    );
  return {
    key: "v1-" + (i + 1),
    title,
    mode,
    level: i < 5 ? "Foundation" : i < 10 ? "Intermediate" : "Advanced",
    minutes: questions.reduce((n, q) => n + (q.rubric ? 6 : 2), 0),
    questions,
  };
});
