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
  TableFooter,
} from "@/components/ui/table";

import type { InkColor } from "@/lib/colors";
import { transitionTimes } from "@/lib/transition-times";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "./ui/select";
import type { Snapshot } from "@/lib/model";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
const TimeCell = memo(function TimeCell({
  fromId,
  toId,
  from,
  to,
  value,
  disabled,
  onCommit,
  onError,
  unit,
}: {
  unit: "minutes" | "hours";
  fromId: string;
  toId: string;
  from: string;
  to: string;
  value: number;
  disabled: boolean;
  onCommit: (fromId: string, toId: string, value: number) => void;
  onError: (message: string) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  return (
    <Input
      variant="cell"
      aria-label={`Transition time ${from} to ${to} (${unit})`}
      inputMode="decimal"
      value={draft}
      disabled={disabled || fromId === toId}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const next = Number(draft);
        if (
          !draft.trim() ||
          !Number.isFinite(next) ||
          next < 0 ||
          next > (unit === "minutes" ? 480 : 8)
        ) {
          setDraft(String(value));
          onError(
            "Time was not applied. Enter a value between 0 and 8 hours (480 minutes).",
          );
          return;
        }
        onError("");
        if (next !== value) onCommit(fromId, toId, next);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") setDraft(String(value));
      }}
    />
  );
});
export function TransitionTimeMatrix({
  snapshot,
  locked = false,
  disabled,
  onChange,
  colors,
}: {
  colors: InkColor[];
  snapshot: Snapshot;
  locked?: boolean;
  disabled: boolean;
  onChange: (costs: NonNullable<Snapshot["transition_times"]>) => void;
}) {
  const labels = useMemo(
    () => ["empty", ...colors.map((c) => String(c.id))],
    [colors],
  );
  const colorById = useMemo(
    () => new Map(colors.map((c) => [String(c.id), c])),
    [colors],
  );
  const matrix = useMemo(
    () => transitionTimes(labels, snapshot),
    [labels, snapshot],
  );
  const defaults = useMemo(
    () => transitionTimes(labels, { setup_time: 0.75 }),
    [labels],
  );
  const [unit, setUnit] = useState<"minutes" | "hours">("minutes");
  const factor = unit === "minutes" ? 60 : 1;
  const [error, setError] = useState("");
  const name = useCallback(
    (id: string) =>
      id === "empty" ? "Empty" : (colorById.get(id)?.name ?? id),
    [colorById],
  );
  const [query, setQuery] = useState("");
  const visibleRows = useMemo(() => {
    const normalizedQuery = query.toLowerCase();
    return normalizedQuery
      ? labels.filter((id) => name(id).toLowerCase().includes(normalizedQuery))
      : labels;
  }, [labels, name, query]);
  const matrixRef = useRef(matrix);
  matrixRef.current = matrix;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const handleCommit = useCallback(
    (fromId: string, toId: string, nextValue: number) => {
      const current = matrixRef.current;
      onChangeRef.current({
        ...current,
        [fromId]: { ...current[fromId], [toId]: nextValue / factor },
      });
    },
    [factor],
  );
  return (
    <section className="input-panel">
      <TableToolbar>
        <TableFilter
          label="Search Transitions"
          query={query}
          onQueryChange={setQuery}
          count={visibleRows.length}
          totalCount={labels.length}
        />
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div className="w-28 sm:w-32">
            <Select
              value={unit}
              items={[
                { value: "minutes", label: "Minutes" },
                { value: "hours", label: "Hours" },
              ]}
              onValueChange={(value) => {
                if (value) setUnit(value);
              }}
            >
              <SelectTrigger aria-label="Transition time unit">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="minutes">Minutes</SelectItem>
                <SelectItem value="hours">Hours</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            variant="outline"
            disabled={disabled}
            onClick={() => {
              setError("");
              onChange(defaults);
            }}
          >
            Restore Defaults
          </Button>
        </div>
      </TableToolbar>

      {error && (
        <p
          className="my-4 border border-destructive p-4 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}
      <TableScroll variant="matrix" label="Scrollable changeover matrix">
        <Table variant="matrix" aria-label="Ink transition time matrix">
          <TableHeader>
            <TableRow>
              <TableHead variant="matrix-label" scope="col">
                From / To ({unit === "minutes" ? "min" : "h"})
              </TableHead>
              {labels.map((to) => {
                const toColor = to !== "empty" ? colorById.get(to) : undefined;
                return (
                  <TableHead scope="col" key={to}>
                    <span className="inline-flex items-center gap-1.5">
                      {toColor && (
                        <Input
                          variant="indicator"
                          type="color"
                          value={toColor.hex}
                          disabled
                          aria-hidden="true"
                          tabIndex={-1}
                        />
                      )}
                      {name(to)}
                    </span>
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={labels.length + 1}>
                  <span className="text-muted-foreground">
                    No matching colors.
                  </span>
                </TableCell>
              </TableRow>
            )}
            {visibleRows.map((from) => {
              const fromColor =
                from !== "empty" ? colorById.get(from) : undefined;
              const fromName = name(from);
              return (
                <TableRow key={from}>
                  <TableHead variant="matrix-label" scope="row">
                    <span className="flex items-center gap-2">
                      {fromColor && (
                        <Input
                          variant="indicator"
                          type="color"
                          value={fromColor.hex}
                          disabled
                          aria-hidden="true"
                          tabIndex={-1}
                        />
                      )}
                      {fromName}
                    </span>
                  </TableHead>
                  {labels.map((to) => (
                    <TableCell
                      variant={from === to ? "matrix-diagonal" : "matrix"}
                      key={to}
                      data-custom={
                        from !== to && matrix[from][to] !== defaults[from][to]
                      }
                    >
                      <TimeCell
                        unit={unit}
                        fromId={from}
                        toId={to}
                        from={fromName}
                        to={name(to)}
                        value={Number(
                          (matrix[from][to] * factor).toPrecision(12),
                        )}
                        disabled={disabled}
                        onError={setError}
                        onCommit={handleCommit}
                      />
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableScroll>
      <TableFooter>
        {disabled && !snapshot.transition_times
          ? "This saved schedule uses legacy setup settings. Create a new project to use parallel cleaning times."
          : locked
            ? "Changeover times locked. Create a new project to edit."
            : "Rows: from · Columns: to. Parallel cleaning uses the longest transition."}
      </TableFooter>
    </section>
  );
}
