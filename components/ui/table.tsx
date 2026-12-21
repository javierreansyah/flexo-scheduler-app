import { Input } from "./input";
import { Button } from "./button";
import { X } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
export function Table({
  className,
  variant = "default",
  ...props
}: ComponentProps<"table"> & { variant?: "default" | "matrix" | "colors" }) {
  return (
    <table
      data-slot="table"
      className={cn(
        "w-full border-separate border-spacing-0 text-sm",
        variant === "matrix" && "w-max min-w-full sm:table-fixed",
        variant === "colors" && "table-fixed",
        className,
      )}
      {...props}
    />
  );
}
export function TableHeader(props: ComponentProps<"thead">) {
  return <thead data-slot="table-header" {...props} />;
}
export function TableBody(props: ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" {...props} />;
}
export function TableRow({
  className,
  variant = "default",
  ...props
}: ComponentProps<"tr"> & { variant?: "default" | "spacer" | "locked" }) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        variant === "spacer" && "h-(--spacer-height)",
        variant === "locked" && "bg-muted/30",
        className,
      )}
      {...props}
    />
  );
}
export function TableHead({
  className,
  scope = "col",
  variant = "default",
  ...props
}: ComponentProps<"th"> & {
  variant?:
    | "default"
    | "inks"
    | "matrix"
    | "matrix-label"
    | "selection"
    | "actions"
    | "swatch";
}) {
  const isRow = scope === "row";
  return (
    <th
      data-slot="table-head"
      scope={scope}
      className={cn(
        "sticky h-11 min-w-24 whitespace-nowrap bg-background px-2 text-left align-middle font-medium text-muted-foreground sm:px-3",
        isRow
          ? "left-0 z-10 border-b border-border"
          : "top-0 z-20 border-b-2 border-border",
        variant === "inks" && "min-w-36 sm:min-w-44",
        variant === "swatch" && "w-16 min-w-16 sm:w-20 sm:min-w-20",
        variant === "matrix-label" &&
          (isRow
            ? "w-px min-w-0 border-r border-border sm:w-40 sm:min-w-40"
            : "left-0 z-30 w-px min-w-0 border-r border-border sm:w-40 sm:min-w-40"),
        variant === "selection" && "w-11 min-w-11 text-center sm:min-w-11",
        variant === "actions" &&
          "w-11 min-w-11 px-1 sm:w-14 sm:min-w-14 sm:px-3",
        variant === "matrix" &&
          "w-16 min-w-16 max-w-16 sm:w-24 sm:min-w-24 sm:max-w-24",
        className,
      )}
      {...props}
    />
  );
}
export function TableCell({
  className,
  variant = "default",
  numeric = false,
  nowrap = false,
  ...props
}: ComponentProps<"td"> & {
  variant?:
    "default" | "inks" | "matrix" | "matrix-diagonal" | "selection" | "actions";
  numeric?: boolean;
  nowrap?: boolean;
}) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "h-11 min-w-24 border-b border-border px-2 py-0 align-middle sm:px-3",
        numeric && "tabular-nums",
        nowrap && "whitespace-nowrap",
        variant === "inks" && "min-w-36 sm:min-w-44",
        variant === "selection" && "w-11 min-w-11 text-center sm:min-w-11",
        variant === "actions" &&
          "w-11 min-w-11 px-1 sm:w-14 sm:min-w-14 sm:px-3",
        variant === "matrix" &&
          "w-16 min-w-16 max-w-16 data-[custom=true]:bg-accent/50 sm:w-24 sm:min-w-24 sm:max-w-24",
        variant === "matrix-diagonal" &&
          "w-16 min-w-16 max-w-16 bg-muted/40 sm:w-24 sm:min-w-24 sm:max-w-24",
        className,
      )}
      {...props}
    />
  );
}
export function TableScroll({
  className,
  variant = "default",
  label = "Scrollable table",
  ...props
}: ComponentProps<"div"> & { variant?: "default" | "matrix"; label?: string }) {
  return (
    <div
      data-slot="table-scroll"
      data-variant={variant}
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn(
        "max-h-120 overflow-auto focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
        className,
      )}
      {...props}
    />
  );
}
export function TableToolbar({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="table-toolbar"
      className={cn(
        "flex flex-col gap-2 py-4 sm:flex-row sm:items-center",
        className,
      )}
      {...props}
    />
  );
}
export function TableActions({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="table-actions"
      className={cn(
        "flex w-full shrink-0 items-center gap-2 sm:ml-auto sm:w-auto",
        className,
      )}
      {...props}
    />
  );
}
export function TableFooter(props: ComponentProps<"p">) {
  return (
    <p
      data-slot="table-footer"
      className="mt-4 text-sm text-muted-foreground"
      {...props}
    />
  );
}

export function TableFilter({
  query,
  onQueryChange,
  count,
  totalCount,
  label = "Search Table",
}: {
  query: string;
  onQueryChange: (query: string) => void;
  count?: number;
  totalCount?: number;
  label?: string;
}) {
  const filtered = Boolean(query.trim()) && totalCount !== undefined;
  return (
    <div className="flex w-full min-w-0 items-center gap-3 sm:w-auto">
      <search className="relative flex min-w-0 flex-1 items-center sm:w-60 sm:flex-none">
        <Input
          className={query ? "w-full pr-9" : "w-full"}
          aria-label={label}
          placeholder="Filter Rows..."
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
        {query && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Clear filter"
            className="absolute right-1"
            onClick={() => onQueryChange("")}
          >
            <X />
          </Button>
        )}
      </search>
      {count !== undefined && (
        <span className="shrink-0 whitespace-nowrap text-sm tabular-nums text-muted-foreground">
          {filtered
            ? `${count} of ${totalCount} rows`
            : `${count} ${count === 1 ? "row" : "rows"}`}
        </span>
      )}
    </div>
  );
}
