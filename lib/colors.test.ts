import { expect, it } from "vitest";
import { colorNames, parseColors, projectColors } from "./colors";
import { example, importProject, initial } from "./model";
it("supports named colors while preserving numeric engine inputs", () => {
  const p = initial(),
    colors = projectColors(p);
  expect(parseColors("Red, Green, Green", colors)).toEqual([1, 2, 2]);
  expect(colorNames([1, 2, 2], colors)).toBe("Red, Green, Green");
  expect(parseColors("1,2", colors)).toEqual([1, 2]);
  expect(importProject(JSON.parse(JSON.stringify(p))).colors).toEqual(p.colors);
  expect(projectColors(example()).map((c) => c.id)).toContain(9);
});
it("generates comma-free fallback names for color IDs above 26", () => {
  const p = initial();
  p.snapshot.jobs = [
    { id: "high-id", quantity: 100, inks: [27, 44], arrival_time: 0 },
  ];
  const derived = projectColors(p);
  expect(derived.filter((c) => c.id >= 27).map((c) => c.name)).toEqual([
    "Color 27",
    "Color 44",
  ]);
  expect(derived.every((c) => !c.name.includes(","))).toBe(true);
  p.colors = derived;
  expect(importProject(JSON.parse(JSON.stringify(p))).colors).toEqual(derived);
});
