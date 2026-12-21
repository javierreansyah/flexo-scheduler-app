import industry from "./industry.json" with { type: "json" };
import type { Snapshot } from "./model";
export type InkCosts = Record<string, Record<string, number>>;
const INDUSTRY_DARKNESS = new Map(
  industry.colors.map((color) => [String(color.id), color.darkness]),
);
export function industryInkCost(from: string, to: string) {
  const level = (id: string) =>
    id === "empty" ? 0 : (INDUSTRY_DARKNESS.get(id) ?? Number(id));
  return Number(level(from) > level(to));
}
export function sameMatrix(a?: InkCosts, b?: InkCosts): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const aKeys = Object.keys(a);
  if (aKeys.length !== Object.keys(b).length) return false;
  for (const from of aKeys) {
    const rowA = a[from];
    const rowB = b[from];
    if (!rowB || !Object.hasOwn(b, from)) return false;
    const toKeys = Object.keys(rowA);
    if (toKeys.length !== Object.keys(rowB).length) return false;
    for (const to of toKeys) {
      if (!Object.hasOwn(rowB, to) || rowA[to] !== rowB[to]) return false;
    }
  }
  return true;
}
export function inkLabels(snapshot: Snapshot, includeIndustry = true) {
  return [
    "empty",
    ...new Set([
      ...(includeIndustry ? industry.jobs.flatMap((j) => j.inks) : []),
      ...snapshot.jobs.flatMap((j) => j.inks),
      ...Object.values(snapshot.machine_states ?? {}).flatMap((s) => s.inks),
      ...Object.keys(snapshot.ink_costs ?? {})
        .filter((k) => k !== "empty")
        .map(Number),
    ]),
  ]
    .filter((v, i) => i === 0 || (Number.isInteger(v) && Number(v) > 0))
    .map(String)
    .sort((a, b) =>
      a === "empty" ? -1 : b === "empty" ? 1 : Number(a) - Number(b),
    );
}
export function inkCostMatrix(labels: string[], existing?: InkCosts): InkCosts {
  return Object.fromEntries(
    labels.map((from) => [
      from,
      Object.fromEntries(
        labels.map((to) => [
          to,
          existing?.[from]?.[to] ?? industryInkCost(from, to),
        ]),
      ),
    ]),
  );
}
export function isIndustryInkMatrix(costs?: InkCosts) {
  return (
    !costs ||
    Object.entries(costs).every(([from, row]) =>
      Object.entries(row).every(
        ([to, cost]) => cost === industryInkCost(from, to),
      ),
    )
  );
}
