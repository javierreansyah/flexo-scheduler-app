import { memo, useCallback, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowDown, ArrowUp } from "lucide-react";

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableScroll,
  TableToolbar,
  TableFilter,
} from "@/components/ui/table";

import { colorNames } from "@/lib/colors";
import type { Job } from "@/lib/model";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsPanel } from "@/components/ui/tabs";

import { Timeline, TimelineControls } from "../timeline";

import { download } from "@/lib/download";
import { useWorkspace } from "./workspace-context";

const DEFAULT_PREFERENCES = { mode: "full", shift: 0, scale: 80 };
const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

type ScheduleRow = {
  machine: string;
  job: Job;
  inks: string;
  setupDuration: number;
};

type SortKey =
  | "machine"
  | "id"
  | "inks"
  | "setup_start"
  | "setupDuration"
  | "start"
  | "completion"
  | "locked";

const SCHEDULE_COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: "machine", label: "Machine" },
  { key: "id", label: "Job" },
  { key: "inks", label: "Inks" },
  { key: "setup_start", label: "Setup (h)", numeric: true },
  { key: "setupDuration", label: "Setup Dur. (h)", numeric: true },
  { key: "start", label: "Start (h)", numeric: true },
  { key: "completion", label: "Complete (h)", numeric: true },
  { key: "locked", label: "Locked" },
];

export const ScheduleResults = memo(function ScheduleResults() {
  const { project, update, colors, colorMap, result, snapshot, setError } =
    useWorkspace();
  const [tab, setTab] = useState("timeline");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey | "">("");
  const [descending, setDescending] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);
  const preferences = project.view ?? DEFAULT_PREFERENCES;
  const cleaningTime = result
    ? !!result.inputSnapshot?.transition_times
    : !!snapshot.transition_times;
  const formatColorNames = useCallback(
    (ids: number[]) => colorNames(ids, colors),
    [colors],
  );
  const handlePreferences = useCallback(
    (view: typeof preferences) => update((p) => ({ ...p, view })),
    [update],
  );
  const allRows = useMemo<ScheduleRow[]>(
    () =>
      Object.entries(result?.schedule ?? {}).flatMap(([machine, jobs]) =>
        jobs.map((job) => ({
          machine,
          job,
          inks: colorNames(job.inks, colors),
          setupDuration: Math.max(0, (job.start ?? 0) - (job.setup_start ?? 0)),
        })),
      ),
    [result?.schedule, colors],
  );
  const visibleRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? allRows.filter(
          (row) =>
            row.machine.toLowerCase().includes(q) ||
            row.job.id.toLowerCase().includes(q) ||
            row.inks.toLowerCase().includes(q) ||
            (row.job.locked ? "yes" : "no").includes(q),
        )
      : allRows;
    if (!sort) return filtered;
    const dir = descending ? -1 : 1;
    return [...filtered].sort((a, b) => {
      switch (sort) {
        case "machine":
          return dir * collator.compare(a.machine, b.machine);
        case "id":
          return dir * collator.compare(a.job.id, b.job.id);
        case "inks":
          return dir * collator.compare(a.inks, b.inks);
        case "setup_start":
          return dir * ((a.job.setup_start ?? 0) - (b.job.setup_start ?? 0));
        case "setupDuration":
          return dir * (a.setupDuration - b.setupDuration);
        case "start":
          return dir * ((a.job.start ?? 0) - (b.job.start ?? 0));
        case "completion":
          return dir * ((a.job.completion ?? 0) - (b.job.completion ?? 0));
        case "locked":
          return (
            dir *
            (Number(Boolean(a.job.locked)) - Number(Boolean(b.job.locked)))
          );
      }
    });
  }, [allRows, query, sort, descending]);
  const virtual = useVirtualizer({
    count: visibleRows.length,
    getScrollElement: () => tableRef.current,
    estimateSize: () => 44,
    overscan: 8,
  });
  const handleSort = (key: SortKey) => {
    if (sort !== key) {
      setSort(key);
      setDescending(false);
    } else if (!descending) {
      setDescending(true);
    } else {
      setSort("");
      setDescending(false);
    }
  };
  const end = Math.max(result?.makespan ?? 0, result?.now ?? snapshot.now, 1);
  return (
    <section className="schedule-results" aria-label="Schedule results">
      <Tabs value={tab} onValueChange={(value) => setTab(String(value))}>
        <div className="flex items-center justify-between gap-x-2 border-b border-border">
          <div className="shrink-0">
            <TabsList aria-label="Schedule views" borderless>
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
              <TabsTrigger value="table">Table</TabsTrigger>
            </TabsList>
          </div>
          <div className="min-w-0 py-2">
            <Button
              variant="outline"
              aria-label="Export Schedule CSV"
              disabled={!result}
              onClick={async () => {
                if (!result) return;
                try {
                  const { scheduleCsv } = await import("@/lib/csv");
                  download(
                    "schedule.csv",
                    scheduleCsv(result, colors),
                    "text/csv",
                  );
                } catch (error) {
                  setError(
                    error instanceof Error ? error.message : String(error),
                  );
                }
              }}
            >
              <span className="sm:hidden">Export CSV</span>
              <span className="hidden sm:inline">Export Schedule CSV</span>
            </Button>
          </div>
        </div>
        <div className="schedule-panels">
          <TabsPanel value="timeline" keepMounted className="h-full">
            <div className="schedule-panel">
              <div className="pt-4">
                <TimelineControls
                  preferences={preferences}
                  onPreferences={handlePreferences}
                  end={end}
                />
              </div>
              <Timeline
                key={project.horizons!.active}
                colorNames={formatColorNames}
                colorMap={colorMap}
                result={result}
                snapshot={snapshot}
                preferences={preferences}
              />
            </div>
          </TabsPanel>
          <TabsPanel value="table" keepMounted className="h-full">
            <section className="schedule-panel" aria-label="Schedule Table">
              <TableToolbar>
                <TableFilter
                  label="Search Schedule"
                  query={query}
                  onQueryChange={setQuery}
                  count={visibleRows.length}
                  totalCount={allRows.length}
                />
              </TableToolbar>
              <TableScroll ref={tableRef} label="Scrollable schedule table">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {SCHEDULE_COLUMNS.map((column) => (
                        <TableHead
                          key={column.key}
                          aria-sort={
                            sort === column.key
                              ? descending
                                ? "descending"
                                : "ascending"
                              : undefined
                          }
                        >
                          <Button
                            variant="ghost"
                            size="header"
                            aria-description="Sortable"
                            onClick={() => handleSort(column.key)}
                          >
                            {column.label}{" "}
                            {sort === column.key &&
                              (descending ? (
                                <ArrowDown aria-hidden="true" />
                              ) : (
                                <ArrowUp aria-hidden="true" />
                              ))}
                          </Button>
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!result ? (
                      <TableRow>
                        <TableCell colSpan={SCHEDULE_COLUMNS.length}>
                          <span className="text-muted-foreground">
                            No jobs scheduled yet.
                          </span>
                        </TableCell>
                      </TableRow>
                    ) : visibleRows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={SCHEDULE_COLUMNS.length}>
                          <span className="text-muted-foreground">
                            No scheduled jobs match your filter.
                          </span>
                        </TableCell>
                      </TableRow>
                    ) : (
                      <>
                        <TableRow
                          variant="spacer"
                          style={
                            {
                              "--spacer-height": `${virtual.getVirtualItems()[0]?.start ?? 0}px`,
                            } as React.CSSProperties
                          }
                        />
                        {virtual.getVirtualItems().map((item) => {
                          const row = visibleRows[item.index];
                          return (
                            <TableRow
                              key={row.job.id}
                              variant={row.job.locked ? "locked" : "default"}
                            >
                              <TableCell nowrap>{row.machine}</TableCell>
                              <TableCell nowrap>{row.job.id}</TableCell>
                              <TableCell nowrap>{row.inks || "—"}</TableCell>
                              <TableCell numeric nowrap>
                                {row.job.setup_start?.toFixed(3)}
                              </TableCell>
                              <TableCell numeric nowrap>
                                {row.setupDuration.toFixed(3)}
                              </TableCell>
                              <TableCell numeric nowrap>
                                {row.job.start?.toFixed(3)}
                              </TableCell>
                              <TableCell numeric nowrap>
                                {row.job.completion?.toFixed(3)}
                              </TableCell>
                              <TableCell nowrap>
                                {row.job.locked ? "Yes" : "No"}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                        <TableRow
                          variant="spacer"
                          style={
                            {
                              "--spacer-height":
                                Math.max(
                                  0,
                                  virtual.getTotalSize() -
                                    (virtual.getVirtualItems().at(-1)?.end ??
                                      0),
                                ) + "px",
                            } as React.CSSProperties
                          }
                        />
                      </>
                    )}
                  </TableBody>
                </Table>
              </TableScroll>
            </section>
          </TabsPanel>
        </div>
      </Tabs>
      <div data-slot="metrics" className="metrics">
        {[
          ["Fitness", result ? result.fitness.toFixed(2) : "—"],
          [
            cleaningTime ? "Cleaning Time" : "Ink Cost",
            result
              ? cleaningTime
                ? `${result.ink_changes.toFixed(2)}h`
                : result.ink_changes.toFixed(2)
              : "—",
          ],
          [
            "Batch Flow",
            result ? `${result.batch_flow_time.toFixed(2)}h` : "—",
          ],
          ["Makespan", result ? `${result.makespan.toFixed(2)}h` : "—"],
          ["Compute Time", result ? `${result.seconds.toFixed(2)}s` : "—"],
        ].map(([label, value]) => (
          <div key={label} className="metric">
            <span className="metric-label">{label}</span>
            <strong className="metric-value">{value}</strong>
          </div>
        ))}
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {result
          ? `Schedule ready. Makespan ${result.makespan.toFixed(2)} hours, fitness ${result.fitness.toFixed(2)}.`
          : ""}
      </span>
    </section>
  );
});
