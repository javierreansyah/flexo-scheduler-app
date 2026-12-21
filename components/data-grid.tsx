import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableScroll,
  TableToolbar,
  TableActions,
  TableFilter,
} from "@/components/ui/table";

import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { NewTableRow, type EntryColumn } from "./new-table-row";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { Input } from "./ui/input";
import { InkCombobox } from "./ui/ink-combobox";

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

function GridInput({
  value,
  onCommit,
  ...props
}: Omit<React.ComponentProps<"input">, "value" | "onChange"> & {
  value: string;
  onCommit: (value: string) => boolean | void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <Input
      variant="cell"
      {...props}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== value) {
          const accepted = onCommit(draft);
          if (accepted === false) setDraft(value);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setDraft(value);
          e.preventDefault();
        }
      }}
    />
  );
}
export function DataGrid({
  rows,
  columns,
  colorMap,
  searchLabel = "Search Table",
  scrollLabel = "Scrollable table",
  onChange,
  onDelete,
  onPasteCells,
  onDeleteMany,
  disabled = false,
  toolbarActions,
  onAppend,
}: {
  rows: Record<string, string>[];
  columns: EntryColumn[];
  colorMap?: ReadonlyMap<string, string>;
  searchLabel?: string;
  scrollLabel?: string;
  onAppend?: (row: Record<string, string>) => string | null;
  onChange: (i: number, key: string, value: string) => boolean | void;
  onDelete: (i: number) => void;
  disabled?: boolean;
  toolbarActions?: React.ReactNode;
  onDeleteMany?: (indices: number[]) => void;
  onPasteCells?: (
    cells: { i: number; key: string; value: string }[],
    append: Record<string, string>[],
  ) => void;
}) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const selectionKey = useMemo(
    () => JSON.stringify(rows.map((r) => [r.id ?? r.name, r.status])),
    [rows],
  );
  useEffect(() => setSelected(new Set()), [selectionKey]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("");
  const [descending, setDescending] = useState(false);
  const data = useMemo(() => {
    const normalizedQuery = query.toLowerCase();
    const indexed = rows.map((row, index) => ({ row, index }));
    const filtered = normalizedQuery
      ? indexed.filter(({ row }) =>
          Object.values(row).some((v) =>
            v.toLowerCase().includes(normalizedQuery),
          ),
        )
      : indexed;
    if (!sort) return filtered;
    const direction = descending ? -1 : 1;
    return [...filtered].sort(
      (a, b) =>
        direction * collator.compare(a.row[sort] ?? "", b.row[sort] ?? ""),
    );
  }, [rows, query, sort, descending]);
  const selectable = useMemo(
    () => data.filter((item) => item.row.status !== "Locked"),
    [data],
  );
  const selectedVisibleCount = useMemo(
    () => selectable.filter((item) => selected.has(item.index)).length,
    [selectable, selected],
  );
  const allSelected =
    selectable.length > 0 && selectedVisibleCount === selectable.length;
  const partiallySelected =
    selectedVisibleCount > 0 && selectedVisibleCount < selectable.length;
  const sortLabel = useMemo(
    () => columns.find((c) => c.key === sort)?.label ?? "",
    [columns, sort],
  );
  const ref = useRef<HTMLDivElement>(null);
  const virtual = useVirtualizer({
    count: data.length,
    getScrollElement: () => ref.current,
    estimateSize: () => 44,
    overscan: 8,
  });
  return (
    <>
      <TableToolbar>
        <TableFilter
          label={searchLabel}
          query={query}
          onQueryChange={setQuery}
          count={data.length}
          totalCount={rows.length}
        />
        {selected.size > 0 && (
          <Button
            variant="destructive"
            size="default"
            aria-label={`Delete ${selected.size} selected`}
            title={`Delete ${selected.size} selected`}
            disabled={disabled}
            onClick={() => {
              onDeleteMany?.(
                [...selected].filter(
                  (i) => rows[i] && rows[i].status !== "Locked",
                ),
              );
              setSelected(new Set());
            }}
          >
            <Trash2 />
            <span>Delete ({selected.size})</span>
          </Button>
        )}
        <TableActions>{toolbarActions}</TableActions>
      </TableToolbar>
      <span className="sr-only" role="status" aria-live="polite">
        {sortLabel
          ? `Sorted by ${sortLabel}, ${descending ? "descending" : "ascending"}, ${data.length} rows.`
          : ""}
      </span>
      <TableScroll ref={ref} label={scrollLabel}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead variant="selection">
                <Checkbox
                  aria-label="Select visible rows"
                  disabled={disabled || selectable.length === 0}
                  checked={allSelected}
                  indeterminate={partiallySelected}
                  onCheckedChange={(checked) =>
                    setSelected(
                      checked
                        ? new Set(selectable.map((item) => item.index))
                        : new Set(),
                    )
                  }
                />
              </TableHead>
              {columns.map((c) => (
                <TableHead
                  key={c.key}
                  variant={c.options ? "inks" : "default"}
                  aria-sort={
                    sort === c.key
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
                    onClick={() => {
                      if (sort !== c.key) {
                        setSort(c.key);
                        setDescending(false);
                      } else if (!descending) {
                        setDescending(true);
                      } else {
                        setSort("");
                        setDescending(false);
                      }
                    }}
                  >
                    {c.label}{" "}
                    {sort === c.key &&
                      (descending ? (
                        <ArrowDown aria-hidden="true" />
                      ) : (
                        <ArrowUp aria-hidden="true" />
                      ))}
                  </Button>
                </TableHead>
              ))}
              <TableHead variant="actions" aria-label="Actions" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              variant="spacer"
              style={
                {
                  "--spacer-height": `${virtual.getVirtualItems()[0]?.start ?? 0}px`,
                } as React.CSSProperties
              }
            />
            {data.length === 0 && query.trim() && (
              <TableRow>
                <TableCell colSpan={columns.length + 2}>
                  <span className="text-muted-foreground">
                    No matching rows.
                  </span>
                </TableCell>
              </TableRow>
            )}
            <>
              {virtual.getVirtualItems().map((item) => {
                const { row: original, index: i } = data[item.index];
                const locked = original.status === "Locked";
                return (
                  <TableRow key={i} variant={locked ? "locked" : "default"}>
                    <TableCell variant="selection">
                      <Checkbox
                        aria-label={`Select row ${i + 1}`}
                        disabled={disabled || locked}
                        checked={selected.has(i)}
                        onCheckedChange={(checked) =>
                          setSelected((old) => {
                            const next = new Set(old);
                            if (checked) next.add(i);
                            else next.delete(i);
                            return next;
                          })
                        }
                      />
                    </TableCell>
                    {columns.map((c, col) => (
                      <TableCell
                        key={c.key}
                        variant={c.options ? "inks" : "default"}
                        numeric={c.key === "quantity" || c.key === "arrival"}
                        nowrap={Boolean(c.readOnly)}
                        onPaste={(e) => {
                          const text = e.clipboardData.getData("text");
                          if (!text.includes("\t") && !text.includes("\n"))
                            return;
                          e.preventDefault();
                          const cells: {
                            i: number;
                            key: string;
                            value: string;
                          }[] = [];
                          const append: Record<string, string>[] = [];
                          text
                            .trimEnd()
                            .split(/\r?\n/)
                            .forEach((line, ri) => {
                              const target = data[item.index + ri];
                              const values: Record<string, string> = {};
                              line.split("\t").forEach((value, ci) => {
                                const column = columns[col + ci];
                                if (column && !column.readOnly) {
                                  if (target) {
                                    if (rows[target.index].status !== "Locked")
                                      cells.push({
                                        i: target.index,
                                        key: column.key,
                                        value,
                                      });
                                  } else values[column.key] = value;
                                }
                              });
                              if (!target && Object.keys(values).length > 0)
                                append.push(values);
                            });
                          if (disabled) return;
                          setSelected(new Set());
                          if (onPasteCells) onPasteCells(cells, append);
                          else
                            cells.forEach((c) => onChange(c.i, c.key, c.value));
                        }}
                      >
                        {c.readOnly ? (
                          <span className="text-sm text-muted-foreground">
                            {original[c.key] ?? "—"}
                          </span>
                        ) : c.options ? (
                          <InkCombobox
                            label={`${c.label} row ${i + 1}`}
                            options={c.options}
                            colorMap={colorMap}
                            value={original[c.key] ?? ""}
                            disabled={disabled || locked}
                            onChange={(value) => onChange(i, c.key, value)}
                          />
                        ) : (
                          <GridInput
                            aria-label={`${c.label} row ${i + 1}`}
                            disabled={disabled || locked}
                            value={original[c.key] ?? ""}
                            onCommit={(value) => onChange(i, c.key, value)}
                          />
                        )}
                      </TableCell>
                    ))}
                    <TableCell variant="actions">
                      <Button
                        variant="ghost"
                        size="icon"
                        title={
                          locked
                            ? "Locked row cannot be deleted"
                            : `Delete row ${i + 1}`
                        }
                        aria-label={`Delete row ${i + 1}`}
                        disabled={disabled || locked}
                        onClick={() => {
                          onDelete(i);
                          setSelected(new Set());
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </>
            <TableRow
              variant="spacer"
              style={
                {
                  "--spacer-height":
                    Math.max(
                      0,
                      virtual.getTotalSize() -
                        (virtual.getVirtualItems().at(-1)?.end ?? 0),
                    ) + "px",
                } as React.CSSProperties
              }
            />
            {onAppend && (
              <NewTableRow
                columns={columns}
                colorMap={colorMap}
                selection
                disabled={disabled}
                onCommit={onAppend}
              />
            )}
          </TableBody>
        </Table>
      </TableScroll>
    </>
  );
}
