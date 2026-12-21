import { memo } from "react";
import { activeNode } from "@/lib/horizons";
import { canOptimize } from "@/lib/can-optimize";
import { validParameters, validWeights } from "@/lib/validation";
import { OptimizeButton } from "@/components/ui/optimize-button";

import { Field } from "@/components/ui/field";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import type { Parameters, Project } from "@/lib/model";
import {
  useOptimizerProgress,
  useSaveStatus,
  useWorkspace,
} from "./workspace-context";
const presets: { value: Project["preset"]; label: string }[] = [
  { value: "low", label: "Quick" },
  { value: "medium", label: "Balanced" },
  { value: "high", label: "Thorough" },
  { value: "custom", label: "Custom" },
];

function blockedReason(project: Project, params: Parameters): string | null {
  const { snapshot, seed } = project;
  if (snapshot.jobs.length === 0)
    return "Add at least one job or load the Industry Example to optimize.";
  if (Object.keys(snapshot.machines).length === 0)
    return "Add at least one machine before optimizing.";
  if (!/^\d+$/.test(seed) || BigInt(seed) > 18446744073709551615n)
    return "Random Seed in Project must be a non-negative integer.";
  if (!validWeights(snapshot.ink_weight, snapshot.batch_flow_time_weight))
    return "Check Cleaning and Flow weights in Project.";
  if (!validParameters(params))
    return "Check custom optimizer parameters in Project.";
  return null;
}

export const OptimizerControls = memo(function OptimizerControls() {
  const {
    project,
    result,
    update,
    ready,
    busy,
    params,
    unavailable,
    optimize,
    cancel,
  } = useWorkspace();
  const progress = useOptimizerProgress();
  const { saveError, savedProject } = useSaveStatus();
  const disabled = busy || !ready || unavailable;
  const runnable = canOptimize(project, params);
  const stale = Boolean(result && activeNode(project).result === undefined);
  const reason =
    ready && !unavailable && !busy && !runnable
      ? blockedReason(project, params)
      : null;
  return (
    <section className="flex w-full flex-col gap-4 md:max-w-sm">
      <h3 className="section-heading">Optimizer</h3>
      <Field group>
        <span>Speed Preset</span>
        <Select
          value={project.preset}
          disabled={disabled}
          items={presets}
          onValueChange={(preset) => {
            if (preset)
              update((p) => ({
                ...p,
                preset,
                custom: preset === "custom" ? { ...params } : p.custom,
              }));
          }}
        >
          <SelectTrigger aria-label="Speed Preset">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {presets.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <OptimizeButton
        busy={busy}
        progress={progress}
        disabled={!ready || unavailable || (!busy && !runnable)}
        onClick={optimize}
        onCancel={cancel}
      />
      <div className="min-h-10">
        {stale ? (
          <p className="border-l-2 border-warning pl-4 text-sm leading-relaxed text-warning">
            Inputs changed. Optimize again to update the schedule.
          </p>
        ) : reason ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {reason}
          </p>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground" role="status">
        {saveError
          ? "Autosave unavailable"
          : savedProject === project
            ? "Saved locally"
            : "Saving..."}
      </p>
    </section>
  );
});
