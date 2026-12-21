import { Fragment, memo, useMemo, useState, type CSSProperties } from "react";
import { timelineSegment } from "@/lib/timeline-segment";

import type { Job, Result, Snapshot } from "@/lib/model";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Slider } from "./ui/slider";
import { Check, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "./ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./ui/tooltip";
type TimelinePreferences = { mode: string; shift: number; scale: number };

const BATCH_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

export function TimelineControls({
  preferences,
  onPreferences,
  end,
}: {
  preferences: TimelinePreferences;
  onPreferences: (value: TimelinePreferences) => void;
  end: number;
}) {
  const { mode: view, shift, scale } = preferences;
  const maxShift = Math.max(0, Math.ceil(end / 8) - 1);
  const currentShift = Math.min(shift, maxShift) + 1;
  const setView = (mode: string) => onPreferences({ ...preferences, mode });
  const setShift = (shift: number) => onPreferences({ ...preferences, shift });
  const setScale = (scale: number) => onPreferences({ ...preferences, scale });
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                size="responsive-menu"
                aria-label="Timeline view"
              />
            }
          >
            <span>{view[0].toUpperCase() + view.slice(1)}</span>
            <ChevronDown aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {["full", "scroll", "shift"].map((mode) => (
              <DropdownMenuItem key={mode} onClick={() => setView(mode)}>
                <span className="flex-1">
                  {mode[0].toUpperCase() + mode.slice(1)}
                </span>
                {view === mode && (
                  <Check className="size-4" aria-hidden="true" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
        {view === "scroll" && (
          <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:flex-none">
            <span className="shrink-0 text-xs text-muted-foreground">Zoom</span>
            <Slider
              variant="timeline"
              aria-label="Timeline Zoom"
              min={20}
              max={240}
              value={scale}
              onValueChange={(value) => setScale(Number(value))}
            />
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
              {scale}px/h
            </span>
          </div>
        )}
        {view === "shift" && (
          <>
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous shift"
              disabled={shift === 0}
              onClick={() => setShift(Math.max(0, shift - 1))}
            >
              <ChevronLeft />
            </Button>
            <span
              aria-label="Current shift"
              className="inline-flex h-9 items-center px-2 text-sm font-medium tabular-nums"
            >
              {currentShift}
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">
              / {maxShift + 1}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next shift"
              disabled={shift >= maxShift}
              onClick={() => setShift(shift + 1)}
            >
              <ChevronRight />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

const DEFAULT_COLOR_NAMES = (ids: number[]) => ids.join(", ");

export const Timeline = memo(function Timeline({
  result,
  snapshot,
  colorNames = DEFAULT_COLOR_NAMES,
  colorMap,
  preferences,
}: {
  result: Result | undefined;
  snapshot: Snapshot;
  colorNames?: (ids: number[]) => string;
  colorMap?: ReadonlyMap<string, string>;
  preferences: TimelinePreferences;
}) {
  const { mode: view, shift, scale } = preferences;
  const [selectedJob, setSelectedJob] = useState<{
    machine: string;
    job: Job;
  } | null>(null);
  const now = result?.now ?? snapshot.now;
  const schedule = useMemo(
    () =>
      result?.schedule ??
      Object.fromEntries(
        Object.keys(snapshot.machines).map((machine) => [machine, []]),
      ),
    [result?.schedule, snapshot.machines],
  );
  const end = Math.max(result?.makespan ?? 0, now, 1);
  const maxShift = Math.max(0, Math.ceil(end / 8) - 1);
  const start = view === "shift" ? Math.min(shift, maxShift) * 8 : 0;
  const span = view === "shift" ? 8 : end;
  const { arrivals, arrivalIndex } = useMemo(() => {
    const unique = [
      ...new Set(
        Object.values(schedule)
          .flat()
          .map((j) => j.arrival_time),
      ),
    ].sort((a, b) => a - b);
    return {
      arrivals: unique,
      arrivalIndex: new Map(unique.map((time, index) => [time, index])),
    };
  }, [schedule]);
  const shiftTicks = useMemo(
    () =>
      Array.from(
        { length: Math.ceil((start + span) / 8) + 1 },
        (_, i) => i * 8,
      ).filter((t) => t >= start && t <= start + span),
    [start, span],
  );
  const activeSelection = useMemo(() => {
    if (!selectedJob || !result) return null;
    const machineJobs = result.schedule[selectedJob.machine];
    const match = machineJobs?.find((j) => j.id === selectedJob.job.id);
    return match ? { machine: selectedJob.machine, job: match } : null;
  }, [selectedJob, result]);
  return (
    <TooltipProvider>
      <section
        className="flex min-h-0 min-w-0 flex-1 flex-col"
        aria-label="Schedule timeline"
      >
        <div
          className="timeline-scroll"
          role="region"
          aria-label="Scrollable timeline"
          tabIndex={0}
        >
          <div
            className="timeline-content"
            style={
              {
                "--timeline-width":
                  view === "scroll" ? `${end * scale + 120}px` : "0px",
              } as CSSProperties
            }
          >
            <div className="lane axis">
              <strong>Machine</strong>
              <div>
                {Array.from({ length: 9 }, (_, i) => (
                  <span
                    key={i}
                    style={
                      { "--position": `${(i / 8) * 100}%` } as CSSProperties
                    }
                  >
                    {(start + (span * i) / 8).toFixed(1)}h
                  </span>
                ))}
              </div>
            </div>
            {Object.entries(schedule).map(([machine, jobs]) => (
              <div className="lane" key={machine}>
                <strong title={machine}>
                  <span>{machine}</span>
                </strong>
                <div className="track">
                  {shiftTicks.map((t) => (
                    <i
                      key={t}
                      className="shift-line"
                      style={
                        {
                          "--position": `${((t - start) / span) * 100}%`,
                        } as CSSProperties
                      }
                    />
                  ))}
                  {now >= start && now <= start + span && (
                    <i
                      className="now-line"
                      style={
                        {
                          "--position": `${((now - start) / span) * 100}%`,
                        } as CSSProperties
                      }
                    />
                  )}
                  {jobs
                    .filter(
                      (j) =>
                        j.completion! > start && j.setup_start! < start + span,
                    )
                    .map((j) => {
                      const setup = timelineSegment(
                        j.setup_start!,
                        j.start!,
                        start,
                        span,
                      );
                      const production = timelineSegment(
                        j.start!,
                        j.completion!,
                        start,
                        span,
                      );
                      const batchColor =
                        BATCH_COLORS[
                          (arrivalIndex.get(j.arrival_time) ?? 0) %
                            BATCH_COLORS.length
                        ];
                      const title = `${j.id} | ${j.quantity} pieces | inks ${colorNames(j.inks)} | setup ${j.setup_start?.toFixed(3)} · ${j.start?.toFixed(3)} | complete ${j.completion?.toFixed(3)}h${j.locked ? " | locked" : ""}`;
                      const setupTitle = `Setup for ${j.id} | ${j.setup_start?.toFixed(3)}–${j.start?.toFixed(3)}h`;
                      const setupButton = (
                        <button
                          type="button"
                          className={`setup-bar ${j.locked ? "locked" : ""}`}
                          aria-label={`Setup for ${j.id}, ${j.setup_start?.toFixed(3)} to ${j.start?.toFixed(3)} hours`}
                          onClick={() => setSelectedJob({ machine, job: j })}
                        />
                      );
                      const jobButton = (
                        <button
                          type="button"
                          className={`job-bar ${j.locked ? "locked" : ""}`}
                          onClick={() => setSelectedJob({ machine, job: j })}
                        />
                      );
                      return (
                        <Fragment key={j.id}>
                          {setup && (
                            <Tooltip>
                              <TooltipTrigger
                                render={setupButton}
                                style={
                                  {
                                    "--position": `${setup.left}%`,
                                    "--job-width": `${setup.width}%`,
                                    "--batch-color": batchColor,
                                  } as CSSProperties
                                }
                              />
                              <TooltipContent>{setupTitle}</TooltipContent>
                            </Tooltip>
                          )}
                          {production && (
                            <Tooltip>
                              <TooltipTrigger
                                render={jobButton}
                                style={
                                  {
                                    "--position": `${production.left}%`,
                                    "--job-width": `${production.width}%`,
                                    "--batch-color": batchColor,
                                  } as CSSProperties
                                }
                              >
                                {j.id}
                              </TooltipTrigger>
                              <TooltipContent>{title}</TooltipContent>
                            </Tooltip>
                          )}
                        </Fragment>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        </div>
        {activeSelection && (
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-4 border border-border bg-card p-4 text-sm"
            role="region"
            aria-label="Selected job details"
          >
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <strong className="font-serif text-base font-normal">
                {activeSelection.job.id}
              </strong>
              <span className="text-muted-foreground">
                {activeSelection.machine}
              </span>
              <span className="tabular-nums">
                {activeSelection.job.quantity.toLocaleString()} pieces
              </span>
              <span className="tabular-nums text-muted-foreground">
                Setup {activeSelection.job.setup_start?.toFixed(2)}h–
                {activeSelection.job.start?.toFixed(2)}h (
                {(
                  (activeSelection.job.start ?? 0) -
                  (activeSelection.job.setup_start ?? 0)
                ).toFixed(2)}
                h)
              </span>
              <span className="tabular-nums text-muted-foreground">
                Run {activeSelection.job.start?.toFixed(2)}h–
                {activeSelection.job.completion?.toFixed(2)}h
              </span>
              {activeSelection.job.inks.length > 0 && (
                <span className="inline-flex flex-wrap items-center gap-2">
                  {colorNames(activeSelection.job.inks)
                    .split(",")
                    .map((n) => n.trim())
                    .filter(Boolean)
                    .map((inkName) => {
                      const hex = colorMap?.get(inkName);
                      return (
                        <span
                          key={inkName}
                          className="inline-flex items-center gap-1 text-xs text-muted-foreground"
                        >
                          {hex && (
                            <Input
                              variant="indicator"
                              type="color"
                              value={hex}
                              disabled
                              aria-hidden="true"
                              tabIndex={-1}
                            />
                          )}
                          {inkName}
                        </span>
                      );
                    })}
                </span>
              )}
              {activeSelection.job.locked && (
                <span className="border border-border px-2 py-0.5 text-xs">
                  Locked
                </span>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Close job details"
              onClick={() => setSelectedJob(null)}
            >
              <X />
            </Button>
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="legend-swatch legend-swatch-setup"
              aria-hidden="true"
            />
            Setup
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="legend-swatch legend-swatch-locked"
              aria-hidden="true"
            />
            Locked Work
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="legend-swatch legend-swatch-now"
              aria-hidden="true"
            />
            Current Time
          </span>
          {arrivals.map((a, i) => (
            <span
              key={a}
              className="batch-label inline-flex items-center gap-1.5"
              style={
                {
                  "--batch-color": BATCH_COLORS[i % BATCH_COLORS.length],
                } as CSSProperties
              }
            >
              <span
                className="legend-swatch legend-swatch-batch"
                aria-hidden="true"
              />
              Batch {a}h
            </span>
          ))}
        </div>
      </section>
    </TooltipProvider>
  );
});
