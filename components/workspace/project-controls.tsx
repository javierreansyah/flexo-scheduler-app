import { Field } from "@/components/ui/field";

import { memo, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowUpRight,
  Download,
  MoreHorizontal,
  Plus,
  Upload,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectGroup,
  SelectGroupLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { activeNode } from "@/lib/horizons";
import { advance, example, importProject, initial } from "@/lib/model";

import { download } from "@/lib/download";
import { useWorkspace } from "./workspace-context";

export const ProjectControls = memo(function ProjectControls() {
  const {
    project,
    update,
    ready,
    busy,
    setError,
    selectCheckpoint,
    labels,
    unavailable,
    snapshot,
    history,
    action,
    replace,
  } = useWorkspace();
  const [arrival, setArrival] = useState(() => String(snapshot.now + 1));
  useEffect(() => {
    setArrival(String(snapshot.now + 1));
  }, [snapshot.now]);
  const arrivalHour = Number(arrival);
  const hasHistory = history.length > 0;
  const activeIsDraft = activeNode(project).result === undefined;
  const arrivalInvalid =
    hasHistory &&
    Boolean(arrival.trim()) &&
    (!Number.isFinite(arrivalHour) || arrivalHour <= snapshot.now);
  const file = useRef<HTMLInputElement>(null);
  const horizonItems = useMemo(
    () =>
      project.horizons!.nodes.map((n) => ({
        value: n.id,
        label: labels.get(n.id),
      })),
    [project.horizons, labels],
  );
  const horizonGroups = useMemo(() => {
    const groups = new Map<
      number,
      NonNullable<typeof project.horizons>["nodes"]
    >();
    for (const n of project.horizons!.nodes) {
      const time = n.state.snapshot.now;
      const list = groups.get(time);
      if (list) list.push(n);
      else groups.set(time, [n]);
    }
    return [...groups.entries()].sort(([a], [b]) => a - b);
  }, [project.horizons]);
  return (
    <>
      <section
        className="flex w-full flex-col gap-4 md:max-w-sm"
        aria-label="Project controls"
      >
        <h3 className="section-heading">Project</h3>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            disabled={busy || !ready}
            className="flex-1"
            onClick={() => replace(initial())}
          >
            <Plus size={14} /> New
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Project actions"
                />
              }
            >
              <MoreHorizontal />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem
                disabled={busy || !ready}
                onClick={() => file.current?.click()}
              >
                <Upload size={16} /> Import Project
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!ready}
                onClick={() =>
                  download(
                    "flexo-project.json",
                    JSON.stringify(project, null, 2),
                  )
                }
              >
                <Download size={16} /> Export Project
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={busy || !ready}
                onClick={() => replace(example())}
              >
                Industry Example
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Field group>
          <span>Horizon</span>
          <Select
            value={project.horizons!.active}
            disabled={busy || !ready}
            onValueChange={(value) => {
              if (value) selectCheckpoint(value);
            }}
            items={horizonItems}
          >
            <SelectTrigger aria-label="Horizon">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {horizonGroups.map(([time, nodes]) => (
                <SelectGroup key={time}>
                  <SelectGroupLabel>Horizon {time}h</SelectGroupLabel>
                  {nodes.map((n) => (
                    <SelectItem key={n.id} value={n.id}>
                      {labels.get(n.id)}
                      {n.unavailable ? " · view only" : ""}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Field>
              Arrival Hour
              <Input
                aria-label="Next batch arrival hour"
                aria-invalid={arrivalInvalid || undefined}
                disabled={busy || !ready || !hasHistory || unavailable}
                type="number"
                min={snapshot.now}
                step="any"
                value={arrival}
                onChange={(e) => setArrival(e.target.value)}
              />
            </Field>
          </div>
          <Button
            variant="outline"
            disabled={
              busy ||
              !ready ||
              !hasHistory ||
              unavailable ||
              !arrival.trim() ||
              arrivalInvalid ||
              activeIsDraft
            }
            onClick={() =>
              action(() => {
                update(advance(project, arrivalHour));
              })
            }
          >
            Start Next Batch <ArrowUpRight size={14} />
          </Button>
        </div>
      </section>
      <Input
        ref={file}
        type="file"
        accept=".json"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f)
            try {
              replace(importProject(JSON.parse(await f.text())));
            } catch (e) {
              setError(e instanceof Error ? e.message : String(e));
            }
          e.target.value = "";
        }}
      />
    </>
  );
});
