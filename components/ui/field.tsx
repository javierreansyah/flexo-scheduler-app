import type { ComponentProps, ReactNode } from "react";
export function Field({
  compact = false,
  group = false,
  children,
  ...props
}: Omit<ComponentProps<"label">, "children"> & {
  compact?: boolean;
  group?: boolean;
  children?: ReactNode;
}) {
  if (group) {
    return (
      <div
        data-slot="field"
        className="flex min-w-0 flex-col gap-2 text-sm text-muted-foreground"
      >
        {children}
      </div>
    );
  }
  return (
    <label
      data-slot="field"
      className={
        compact
          ? "flex w-fit min-w-0 flex-col gap-2 text-sm text-muted-foreground"
          : "flex min-w-0 flex-col gap-2 text-sm text-muted-foreground"
      }
      {...props}
    >
      {children}
    </label>
  );
}
