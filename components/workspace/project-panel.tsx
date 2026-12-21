import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { activeNode, branchIds, deleteBranch } from "@/lib/horizons";
import type { Parameters } from "@/lib/model";
import { validParameters, validWeights } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import { HorizonGraph } from "@/components/ui/horizon-graph";

import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";

import { isIndustryInkMatrix } from "@/lib/ink-costs";

import { useWorkspace } from "./workspace-context";
const parameterLabels: Record<keyof Parameters, string> = {
  evaluations: "Evaluations",
  starts: "Independent Starts",
  stage_length: "Evaluations per Temperature",
  t_max: "Starting Temperature",
  t_min: "Final Temperature",
  rcl_alpha: "Construction Randomness (RCL alpha)",
  p_inter: "Between-Machine Move Probability",
  p_shift: "Shift Move Probability",
  p_block: "Block Move Probability",
};
const PARAMETER_KEYS = Object.keys(parameterLabels) as (keyof Parameters)[];

function NumericFieldInput({
  value,
  disabled,
  invalid,
  min,
  ariaLabel,
  onCommit,
}: {
  value: number;
  disabled: boolean;
  invalid?: boolean;
  min?: number;
  ariaLabel?: string;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => {
    setDraft((current) =>
      Number(current) === value && current.trim() !== ""
        ? current
        : String(value),
    );
  }, [value]);
  return (
    <Input
      disabled={disabled}
      aria-label={ariaLabel}
      aria-invalid={invalid || undefined}
      type="number"
      min={min}
      step="any"
      value={draft}
      onChange={(e) => {
        const text = e.target.value;
        setDraft(text);
        if (text.trim() !== "" && Number.isFinite(Number(text))) {
          onCommit(Number(text));
        }
      }}
      onBlur={() => {
        if (!draft.trim() || !Number.isFinite(Number(draft))) {
          setDraft(String(value));
        }
      }}
    />
  );
}

export function ProjectPanel() {
  const {
    project,
    action,
    update,
    ready,
    busy,
    snapshot,
    changeSnapshot,
    selectCheckpoint,
    labels,
    unavailable,
  } = useWorkspace();
  const [deleting, setDeleting] = useState<string | null>(null);
  let removedCheckpoints = 0;
  let removedDrafts = 0;
  if (deleting) {
    const ids = branchIds(project, deleting);
    for (const n of project.horizons!.nodes) {
      if (!ids.has(n.id)) continue;
      if (n.result !== undefined) removedCheckpoints++;
      else removedDrafts++;
    }
  }
  const disabled = busy || !ready || unavailable;
  const seedInvalid =
    !/^\d+$/.test(project.seed) || BigInt(project.seed) > 18446744073709551615n;
  const weightsInvalid = !validWeights(
    snapshot.ink_weight,
    snapshot.batch_flow_time_weight,
  );
  const customInvalid =
    project.preset === "custom" && !validParameters(project.custom);
  const isRoot = activeNode(project).parent === null;
  return (
    <section className="flex flex-col gap-6">
      <HorizonGraph
        project={project}
        labels={labels}
        disabled={busy || !ready}
        onSelect={selectCheckpoint}
      />
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {labels.get(project.horizons!.active)}
        </p>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Delete branch"
          title={
            isRoot
              ? "Root checkpoint cannot be deleted"
              : "Delete active branch"
          }
          disabled={busy || !ready || isRoot}
          onClick={() => setDeleting(project.horizons!.active)}
        >
          <Trash2 />
        </Button>
      </div>

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <DialogContent
          finalFocus={() =>
            document.querySelector<HTMLButtonElement>(
              '[aria-label="Horizon graph"] button[aria-pressed="true"]',
            )
          }
        >
          <DialogTitle>Delete Branch?</DialogTitle>
          <DialogDescription>
            {deleting ? labels.get(deleting) : ""}. This permanently deletes{" "}
            {removedCheckpoints} checkpoints and {removedDrafts} drafts,
            including all descendants. Its parent and other branches are
            preserved.
          </DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              aria-label="Confirm delete branch"
              disabled={busy || !ready}
              onClick={() => {
                if (deleting) {
                  action(() => update((p) => deleteBranch(p, deleting)));
                  setDeleting(null);
                }
              }}
            >
              <Trash2 /> Delete Branch
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {!isIndustryInkMatrix(snapshot.ink_costs) && (
        <p className="border-l-2 border-warning pl-4 text-sm leading-relaxed text-warning">
          Presets were calibrated for standard ink costs.
        </p>
      )}
      <section className="flex flex-col gap-4">
        <h3 className="section-heading">Optimizer Parameters</h3>
        <div className="grid grid-cols-1 items-end gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          <Field>
            Random Seed
            <Input
              disabled={disabled}
              aria-label="Random Seed"
              aria-invalid={seedInvalid || undefined}
              inputMode="numeric"
              value={project.seed}
              onChange={(e) => update((p) => ({ ...p, seed: e.target.value }))}
            />
          </Field>
          <Field>
            {snapshot.transition_times ? "Cleaning Weight" : "Ink Weight"}
            <NumericFieldInput
              disabled={disabled}
              min={0}
              invalid={weightsInvalid}
              value={snapshot.ink_weight}
              onCommit={(ink_weight) => changeSnapshot({ ink_weight })}
            />
          </Field>
          <Field>
            Flow Weight
            <NumericFieldInput
              disabled={disabled}
              min={0}
              invalid={weightsInvalid}
              value={snapshot.batch_flow_time_weight}
              onCommit={(batch_flow_time_weight) =>
                changeSnapshot({ batch_flow_time_weight })
              }
            />
          </Field>
          {project.preset === "custom" &&
            PARAMETER_KEYS.map((key) => (
              <Field key={key}>
                {parameterLabels[key]}
                <NumericFieldInput
                  disabled={disabled}
                  ariaLabel={parameterLabels[key]}
                  invalid={customInvalid}
                  value={project.custom[key]}
                  onCommit={(nextValue) =>
                    update((p) => ({
                      ...p,
                      custom: { ...p.custom, [key]: nextValue },
                    }))
                  }
                />
              </Field>
            ))}
        </div>
        {seedInvalid && (
          <p className="text-xs text-destructive">
            Random Seed must be a whole number between 0 and
            18446744073709551615.
          </p>
        )}
        {weightsInvalid && (
          <p className="text-xs text-destructive">
            Cleaning and Flow weights must be non-negative, with at least one
            greater than 0.
          </p>
        )}
        {customInvalid && (
          <p className="text-xs text-destructive">
            Check custom parameter bounds: positive counts, starting temperature
            above final temperature, RCL alpha between 0 and 1, and move
            probabilities summing to at most 1.
          </p>
        )}
      </section>
    </section>
  );
}
