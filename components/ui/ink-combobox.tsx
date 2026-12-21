import { Combobox } from "@base-ui/react/combobox";
import { useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { Input } from "./input";

export function InkCombobox({
  label,
  variant = "cell",
  options,
  colorMap,
  value,
  disabled,
  onChange,
}: {
  label: string;
  variant?: "cell" | "default";
  options: string[];
  colorMap?: ReadonlyMap<string, string>;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const selected = value
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  return (
    <Combobox.Root
      multiple
      items={options}
      value={selected}
      disabled={disabled}
      autoHighlight
      open={open}
      onOpenChange={setOpen}
      inputValue={query}
      onInputValueChange={setQuery}
      onValueChange={(items) => {
        onChange(items.join(", "));
        setQuery("");
      }}
    >
      <Combobox.Chips
        data-slot="ink-chips"
        ref={anchor}
        className={`flex h-9 w-full min-w-0 flex-nowrap items-center gap-1 overflow-x-auto rounded-none border bg-transparent py-1 transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/50 data-disabled:cursor-not-allowed data-disabled:opacity-50 ${variant === "default" ? "border-input px-3" : "border-transparent px-1 hover:not-data-disabled:border-border"}`}
      >
        {selected.map((name, index) => {
          const hex = colorMap?.get(name);
          return (
            <Combobox.Chip
              key={`${name}-${index}`}
              className="flex shrink-0 items-center gap-1.5 border border-border bg-muted pl-2 pr-0.5 text-sm"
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
              <span>{name}</span>
              <Combobox.ChipRemove
                aria-label={`Remove ${name}`}
                className="inline-flex size-6 items-center justify-center outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3.5" />
              </Combobox.ChipRemove>
            </Combobox.Chip>
          );
        })}
        <Combobox.Input
          aria-label={label}
          placeholder={selected.length ? "" : "Choose Inks"}
          className="min-w-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          onKeyDown={(event) => {
            if (event.key === "Enter") event.stopPropagation();
            if (event.key === "Tab" && query.trim()) {
              const match = options.find(
                (option) =>
                  !selected.includes(option) &&
                  option.toLowerCase().includes(query.trim().toLowerCase()),
              );
              if (match) {
                event.preventDefault();
                onChange([...selected, match].join(", "));
                setQuery("");
                setOpen(false);
              }
            }
          }}
        />
      </Combobox.Chips>
      <Combobox.Portal>
        <Combobox.Positioner
          anchor={anchor}
          side={variant === "default" ? "top" : "bottom"}
          sideOffset={4}
          className="z-50"
        >
          <Combobox.Popup
            data-slot="ink-popup"
            className="max-h-60 min-w-(--anchor-width) overflow-auto border border-border bg-popover p-1 text-popover-foreground shadow-lg"
          >
            <Combobox.Empty className="px-2 py-2 text-sm text-muted-foreground empty:py-0">
              No colors found.
            </Combobox.Empty>
            <Combobox.List>
              {(item: string) => {
                const hex = colorMap?.get(item);
                return (
                  <Combobox.Item
                    key={item}
                    value={item}
                    className="flex min-h-9 cursor-default items-center justify-between gap-2 px-2 text-sm outline-none data-highlighted:bg-accent data-selected:font-medium"
                  >
                    <span className="flex items-center gap-2">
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
                      <span>{item}</span>
                    </span>
                    <Combobox.ItemIndicator>
                      <Check className="size-4" />
                    </Combobox.ItemIndicator>
                  </Combobox.Item>
                );
              }}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
