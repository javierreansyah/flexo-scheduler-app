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
  TableFooter,
} from "@/components/ui/table";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { NewTableRow } from "./new-table-row";
import { AddEntryDialog } from "./add-entry-dialog";
import type { InkColor } from "@/lib/colors";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
export function ColorCatalog({
  colors,
  used,
  locked = false,
  disabled,
  onChange,
}: {
  colors: InkColor[];
  used: Set<number>;
  locked?: boolean;
  disabled: boolean;
  onChange: (colors: InkColor[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const normalizedQuery = query.toLowerCase();
  const filtered = normalizedQuery
    ? colors.filter((c) =>
        [c.name, c.hex].some((value) =>
          value.toLowerCase().includes(normalizedQuery),
        ),
      )
    : colors;
  function addColor(row: Record<string, string>) {
    const name = row.name?.trim(),
      hex = row.hex ?? "#808080";
    if (!name || name.includes(","))
      return "Enter a color name without commas.";
    if (colors.some((color) => color.name.toLowerCase() === name.toLowerCase()))
      return "Color names must be unique.";
    setError("");
    onChange([
      ...colors,
      {
        id: Math.max(0, ...colors.map((color) => color.id)) + 1,
        name,
        hex,
      },
    ]);
    return null;
  }
  return (
    <section className="input-panel">
      <TableToolbar>
        <TableFilter
          label="Search Colors"
          query={query}
          onQueryChange={setQuery}
          count={filtered.length}
          totalCount={colors.length}
        />
        <TableActions>
          <AddEntryDialog
            title="Add Color"
            columns={[
              { key: "name", label: "Color Name" },
              { key: "hex", label: "Color Swatch", type: "color" },
            ]}
            disabled={disabled}
            onCommit={addColor}
          />
        </TableActions>
      </TableToolbar>
      {error && (
        <p
          className="mb-4 border border-destructive p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}
      <TableScroll label="Scrollable colors table">
        <Table variant="colors" aria-label="Colors">
          <TableHeader>
            <TableRow>
              <TableHead variant="swatch" scope="col">
                Swatch
              </TableHead>
              <TableHead scope="col">Color Name</TableHead>
              <TableHead variant="actions" aria-label="Actions" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && query.trim() && (
              <TableRow>
                <TableCell colSpan={3}>
                  <span className="text-muted-foreground">
                    No matching colors.
                  </span>
                </TableCell>
              </TableRow>
            )}
            {filtered.map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <Input
                    variant="swatch"
                    type="color"
                    aria-label={`Swatch ${c.name}`}
                    value={c.hex}
                    disabled={disabled}
                    onChange={(e) => {
                      setError("");
                      onChange(
                        colors.map((x) =>
                          x.id === c.id ? { ...x, hex: e.target.value } : x,
                        ),
                      );
                    }}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    key={`${c.id}:${c.name}`}
                    variant="cell"
                    aria-label={`Color Name ${c.id}`}
                    defaultValue={c.name}
                    disabled={disabled}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                      if (e.key === "Escape") {
                        e.currentTarget.value = c.name;
                        setError("");
                      }
                    }}
                    onBlur={(e) => {
                      const name = e.target.value.trim();
                      if (name === c.name) {
                        e.target.value = c.name;
                        setError("");
                        return;
                      }
                      if (!name || name.includes(",")) {
                        e.target.value = c.name;
                        setError(
                          "Color rename reverted. Enter a color name without commas.",
                        );
                        return;
                      }
                      if (
                        colors.some(
                          (x) =>
                            x.id !== c.id &&
                            x.name.toLowerCase() === name.toLowerCase(),
                        )
                      ) {
                        e.target.value = c.name;
                        setError(
                          `Color rename reverted. "${name}" is already in use.`,
                        );
                        return;
                      }
                      setError("");
                      onChange(
                        colors.map((x) => (x.id === c.id ? { ...x, name } : x)),
                      );
                    }}
                  />
                </TableCell>
                <TableCell variant="actions">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${c.name}`}
                    disabled={disabled || used.has(c.id)}
                    title={
                      used.has(c.id)
                        ? "This color is used by jobs or machine states"
                        : "Remove color"
                    }
                    onClick={() => {
                      setError("");
                      onChange(colors.filter((x) => x.id !== c.id));
                    }}
                  >
                    <Trash2 />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            <NewTableRow
              disabled={disabled}
              columns={[
                { key: "hex", label: "Color Swatch", type: "color" },
                { key: "name", label: "Color Name" },
              ]}
              onCommit={addColor}
            />
          </TableBody>
        </Table>
      </TableScroll>
      <TableFooter>
        {locked
          ? "Color catalog locked. Create a new project to edit."
          : `${colors.length} ${colors.length === 1 ? "color" : "colors"} in catalog`}
      </TableFooter>
    </section>
  );
}
