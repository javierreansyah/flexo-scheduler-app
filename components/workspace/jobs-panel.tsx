import { useMemo } from "react";
import { editJob } from "@/lib/job-edits";
import { TableFooter } from "@/components/ui/table";

import { colorNames, parseColors } from "@/lib/colors";
import { AddEntryDialog } from "../add-entry-dialog";
import { DataGrid } from "../data-grid";

import { CsvActions } from "./csv-actions";
import { useWorkspace } from "./workspace-context";
const jobColumns = [
  { key: "id", label: "Job ID" },
  { key: "quantity", label: "Quantity" },
  { key: "inks", label: "Inks" },
  { key: "arrival", label: "Arrival (h)", readOnly: true },
  { key: "status", label: "Status", readOnly: true },
];

export function JobsPanel() {
  const {
    ready,
    busy,
    snapshot,
    colors,
    colorMap,
    fixed,
    movable,
    changeSnapshot,
    action,
    appendJobs,
  } = useWorkspace();
  const colorNamesList = useMemo(
    () => colors.map((color) => color.name),
    [colors],
  );
  const rows = useMemo(
    () =>
      snapshot.jobs.map((j) => ({
        id: j.id,
        quantity: String(j.quantity),
        inks: colorNames(j.inks, colors),
        arrival: String(j.arrival_time),
        status: fixed.has(String(j.id)) ? "Locked" : "Movable",
      })),
    [snapshot.jobs, colors, fixed],
  );
  const columns = useMemo(
    () =>
      jobColumns.map((column) =>
        column.key === "inks" ? { ...column, options: colorNamesList } : column,
      ),
    [colorNamesList],
  );
  const dialogColumns = useMemo(
    () => [
      { key: "id", label: "Job ID" },
      { key: "quantity", label: "Quantity", type: "number" as const },
      { key: "inks", label: "Inks", options: colorNamesList },
    ],
    [colorNamesList],
  );
  function addJob(row: Record<string, string>) {
    const id = row.id?.trim();
    const quantity = Number(row.quantity);
    const inks = parseColors(row.inks ?? "", colors);
    if (!id || !Number.isInteger(quantity) || quantity < 1)
      return "Enter a job ID and a positive whole quantity.";
    if (snapshot.jobs.some((job) => job.id === id))
      return "Job IDs must be unique.";
    if (
      inks.some(
        (ink) =>
          !Number.isInteger(ink) || !colors.some((color) => color.id === ink),
      )
    )
      return "Choose inks from the color catalog.";
    appendJobs([{ id, quantity, inks, arrival_time: snapshot.now }]);
    return null;
  }
  function removeJobs(indices: number[]) {
    const removable = indices.filter(
      (i) => snapshot.jobs[i] && !fixed.has(String(snapshot.jobs[i].id)),
    );
    if (removable.length === 0) return;
    changeSnapshot({
      jobs: snapshot.jobs.filter((_, i) => !removable.includes(i)),
    });
  }
  return (
    <>
      <DataGrid
        scrollLabel="Scrollable jobs table"
        toolbarActions={
          <>
            <AddEntryDialog
              title="Add Job"
              columns={dialogColumns}
              colorMap={colorMap}
              disabled={busy || !ready}
              onCommit={addJob}
            />
            <CsvActions kind="jobs" />
          </>
        }
        rows={rows}
        columns={columns}
        colorMap={colorMap}
        onAppend={addJob}
        onDeleteMany={removeJobs}
        onPasteCells={(cells, append) =>
          action(() => {
            const jobs = structuredClone(snapshot.jobs);
            for (const c of cells) {
              jobs[c.i] = editJob(jobs[c.i], c.key, c.value, colors);
            }
            for (const r of append)
              jobs.push({
                id: r.id || `J-${Date.now()}-${jobs.length}`,
                quantity: Number(r.quantity ?? 10000),
                inks: parseColors(r.inks ?? "", colors),
                arrival_time: snapshot.now,
              });
            changeSnapshot({ jobs });
          })
        }
        disabled={busy || !ready}
        onDelete={(i) => removeJobs([i])}
        onChange={(i, key, value) =>
          action(() => {
            if (fixed.has(snapshot.jobs[i].id)) return;
            const jobs = snapshot.jobs.map((j, k) =>
              k !== i ? j : editJob(j, key, value, colors),
            );
            changeSnapshot({ jobs });
          })
        }
      />
      <TableFooter>
        {movable} movable · {fixed.size} locked · current time {snapshot.now}h
      </TableFooter>
    </>
  );
}
