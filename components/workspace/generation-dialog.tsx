import { useState, type RefObject } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { randomJobs, random } from "@/lib/model";
import { useWorkspace } from "./workspace-context";
export function GenerationDialog({
  kind,
  open,
  onOpenChange,
  trigger,
}: {
  kind: "jobs" | "machines";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: RefObject<HTMLElement | null>;
}) {
  const [count, setCount] = useState(kind === "jobs" ? "" : "3");
  const [error, setError] = useState("");
  const {
    project,
    snapshot,
    history,
    colors,
    appendJobs,
    changeSnapshot,
    busy,
    ready,
    physicalLocked,
  } = useWorkspace();
  const disabled = busy || !ready || (kind === "machines" && physicalLocked);
  const maxCount = kind === "jobs" ? 10000 : 100;
  const parsed = Number(count);
  const countInvalid =
    count !== "" &&
    (!Number.isInteger(parsed) || parsed < 1 || parsed > maxCount);
  const canGenerate =
    !disabled &&
    count !== "" &&
    !countInvalid &&
    (kind !== "jobs" || colors.length > 0);
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setError("");
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent finalFocus={trigger}>
        <DialogTitle>
          Generate {kind === "jobs" ? "Jobs" : "Machines"}
        </DialogTitle>
        <DialogDescription>
          {kind === "jobs"
            ? "Append generated jobs to this batch."
            : "Replace the machine list and reset initial machine states."}
        </DialogDescription>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (disabled) return;
            if (!canGenerate) {
              setError(
                kind === "jobs" && colors.length === 0
                  ? "Add at least one color to the catalog first."
                  : `Enter a whole number between 1 and ${maxCount.toLocaleString()}.`,
              );
              return;
            }
            try {
              if (kind === "jobs")
                appendJobs(
                  randomJobs(
                    parsed,
                    Number(project.seed),
                    snapshot.now,
                    "B" + history.length + "-" + snapshot.jobs.length + "-",
                    colors,
                  ),
                );
              else {
                const rng = random(Number(project.seed));
                changeSnapshot({
                  machines: Object.fromEntries(
                    Array.from({ length: parsed }, (_, i) => [
                      "Machine " + (i + 1),
                      Math.round(
                        [112, 224, 175][Math.floor(rng() * 3)] *
                          (0.85 + 0.3 * rng()) *
                          100,
                      ) / 100,
                    ]),
                  ),
                  machine_states: {},
                });
              }
              setError("");
              onOpenChange(false);
            } catch (error) {
              setError(error instanceof Error ? error.message : String(error));
            }
          }}
        >
          <Field>
            Count (1–{maxCount.toLocaleString()})
            <Input
              aria-label={
                kind === "jobs" ? "Jobs to generate" : "Machines to generate"
              }
              aria-invalid={countInvalid || undefined}
              type="number"
              required
              min={1}
              max={maxCount}
              placeholder="Count"
              value={count}
              onChange={(e) => {
                setCount(e.target.value);
                setError("");
              }}
              disabled={disabled}
            />
          </Field>
          {countInvalid && (
            <p className="text-xs text-destructive">
              Enter a whole number between 1 and {maxCount.toLocaleString()}.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={kind === "machines" ? "destructive" : "default"}
              disabled={!canGenerate}
            >
              Generate {kind === "jobs" ? "Jobs" : "Machines"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
