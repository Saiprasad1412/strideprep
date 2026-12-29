import { snapshot, type Catalog } from "./data.js";
export const durations = [30, 60, 90, 100] as const;
export type Duration = (typeof durations)[number];
const bank = snapshot();
const byId = new Map(bank.questions.map((q) => [q.id, q]));
// Keep the original 90-day sequence immutable. Shorter plans sample each topic
// block, maintaining both tracks and only introducing Hard after its foundations.
export function personalized(
  template: Catalog["days"],
  duration: Duration = 90,
): Catalog["days"] {
  if (duration === 90) return template;
  const row = (i: number, ids: string[]) => ({
    day: i + 1,
    ids,
    minutes: ids.reduce((n, id) => n + byId.get(id)!.minutes, 0),
  });
  if (duration === 100) {
    const split: string[][] = [];
    for (let i = 0; i < template.length; i++) {
      const ids = template[i].ids;
      if ((i + 1) % 9 === 0) {
        const a = ids.filter((id) => byId.get(id)!.subject === "DSA");
        const b = ids.filter((id) => byId.get(id)!.subject === "SQL");
        split.push([a[0], b[0]], [...a.slice(1), ...b.slice(1)]);
      } else split.push(ids);
    }
    return split.map((ids, i) => row(i, ids));
  }
  const seen = new Set<string>();
  const all = template.flatMap((d) => d.ids);
  return Array.from({ length: duration }, (_, i) => {
    const from = Math.floor((i * 90) / duration),
      to = Math.floor(((i + 1) * 90) / duration);
    const block = template.slice(from, to).flatMap((d) => d.ids);
    const eligibleHard = block.find(
      (id) =>
        byId.get(id)!.difficulty === "Hard" &&
        byId.get(id)!.requires.every((r) => seen.has(r)),
    );
    const ids: string[] = [];
    for (const subject of ["DSA", "SQL"]) {
      if (eligibleHard && byId.get(eligibleHard)!.subject === subject)
        ids.push(eligibleHard);
      for (const id of [...block, ...all]) {
        const q = byId.get(id)!;
        if (
          q.subject !== subject ||
          q.difficulty === "Hard" ||
          seen.has(id) ||
          ids.includes(id)
        )
          continue;
        if (ids.filter((x) => byId.get(x)!.subject === subject).length === 2)
          break;
        ids.push(id);
      }
    }
    ids.forEach((id) => seen.add(id));
    return row(i, ids);
  });
}
