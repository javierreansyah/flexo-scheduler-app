import { validateJobs, validateMachines } from "@/lib/validation";
import {
  activeNode,
  selectNode,
  selectedResult,
  nodeLabels,
} from "@/lib/horizons";
import { transitionTimes } from "@/lib/transition-times";

import { useOptimizer } from "@/hooks/use-optimizer";
import { useProject } from "@/hooks/use-project";
import { projectColors } from "@/lib/colors";
import { inkCostMatrix, sameMatrix } from "@/lib/ink-costs";
import { parameters, type Job, type Project } from "@/lib/model";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

type SaveStatus = { savedProject: Project | null; saveError: boolean };

function formatError(error: unknown) {
  if (error instanceof Error) return error.message;
  return String(error).replace(/^Error:\s*/, "");
}

function useWorkspaceState() {
  const {
    persist,
    replaceProject,
    project,
    update,
    ready,
    savedProject,
    saveError,
    error,
    setError,
  } = useProject();
  const snapshot = project.snapshot;
  const history = project.history;
  const physicalLocked = history.length > 0;
  const colors = useMemo(
    () =>
      projectColors({
        ...project,
        colors: project.colors,
        snapshot,
      }),
    [
      project.colors,
      snapshot.jobs,
      snapshot.machine_states,
      snapshot.transition_times,
      snapshot.ink_costs,
    ],
  );
  const usedColors = useMemo(
    () =>
      new Set([
        ...snapshot.jobs.flatMap((j) => j.inks),
        ...Object.values(snapshot.machine_states ?? {}).flatMap((s) => s.inks),
      ]),
    [snapshot.jobs, snapshot.machine_states],
  );
  const colorMap = useMemo(
    () => new Map(colors.map((c) => [c.name, c.hex])),
    [colors],
  );
  const [pendingReplace, setPendingReplace] = useState<Project | null>(null);
  const unavailable = useMemo(
    () => !!activeNode(project).unavailable,
    [project.horizons],
  );
  useEffect(() => {
    if (unavailable) return;
    const ids = ["empty", ...colors.map((c) => String(c.id))];
    const complete = inkCostMatrix(ids, snapshot.ink_costs);
    const times =
      snapshot.transition_times || !physicalLocked
        ? transitionTimes(ids, snapshot)
        : undefined;
    if (
      !sameMatrix(complete, snapshot.ink_costs) ||
      !sameMatrix(times, snapshot.transition_times)
    )
      update((p) => ({
        ...p,
        snapshot: {
          ...p.snapshot,
          ink_costs: complete,
          ...(times ? { transition_times: times } : {}),
        },
      }));
  }, [unavailable, colors, snapshot, physicalLocked, update]);

  const fixed = useMemo(
    () =>
      new Set(
        Object.values(snapshot.locked)
          .flat()
          .map((j) => String(j.id)),
      ),
    [snapshot.locked],
  );
  const movable = useMemo(
    () => snapshot.jobs.filter((j) => !fixed.has(String(j.id))).length,
    [snapshot.jobs, fixed],
  );
  const params = useMemo(
    () =>
      project.preset === "custom"
        ? project.custom
        : parameters(movable, project.preset),
    [project.preset, project.custom, movable],
  );
  const result = useMemo(
    () => selectedResult(project),
    [project.horizons, project.history],
  );
  const labels = useMemo(() => nodeLabels(project), [project.horizons]);

  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const colorsRef = useRef(colors);
  colorsRef.current = colors;
  const historyRef = useRef(history);
  historyRef.current = history;

  const selectCheckpoint = useCallback(
    (id: string) => {
      update((p) => selectNode(p, id));
    },
    [update],
  );
  const changeSnapshot = useCallback(
    (change: Partial<Project["snapshot"]>) => {
      const next = { ...snapshotRef.current, ...change };
      validateJobs(next.jobs, colorsRef.current);
      validateMachines(next.machines, next.machine_states, colorsRef.current);
      update((p) => ({ ...p, snapshot: { ...p.snapshot, ...change } }));
    },
    [update],
  );
  const action = useCallback(
    (fn: () => void) => {
      try {
        setError("");
        fn();
        return true;
      } catch (e) {
        setError(formatError(e));
        return false;
      }
    },
    [setError],
  );
  const replace = useCallback(
    (p: Project) => {
      if (historyRef.current.length || snapshotRef.current.jobs.length) {
        setPendingReplace(p);
        return;
      }
      replaceProject(p);
      setError("");
    },
    [replaceProject, setError],
  );
  const confirmReplace = useCallback(() => {
    if (!pendingReplace) return;
    replaceProject(pendingReplace);
    setPendingReplace(null);
    setError("");
  }, [pendingReplace, replaceProject, setError]);
  const cancelReplace = useCallback(() => {
    setPendingReplace(null);
  }, []);
  const appendJobs = useCallback(
    (jobs: Job[]) => {
      changeSnapshot({ jobs: [...snapshotRef.current.jobs, ...jobs] });
    },
    [changeSnapshot],
  );

  const { busy, progress, optimize, cancel } = useOptimizer(
    project,
    persist,
    params,
    update,
    setError,
  );
  const value = useMemo(
    () => ({
      project,
      update,
      ready,
      error,
      setError,
      unavailable,
      labels,
      selectCheckpoint,
      snapshot,
      history,
      physicalLocked,
      colors,
      colorMap,
      fixed,
      movable,
      params,
      result,
      changeSnapshot,
      action,
      replace,
      pendingReplace,
      confirmReplace,
      cancelReplace,
      appendJobs,
      usedColors,
      busy,
      optimize,
      cancel,
    }),
    [
      project,
      update,
      ready,
      error,
      setError,
      unavailable,
      labels,
      selectCheckpoint,
      snapshot,
      history,
      physicalLocked,
      colors,
      colorMap,
      fixed,
      movable,
      params,
      result,
      changeSnapshot,
      action,
      replace,
      pendingReplace,
      confirmReplace,
      cancelReplace,
      appendJobs,
      usedColors,
      busy,
      optimize,
      cancel,
    ],
  );
  const saveStatus = useMemo<SaveStatus>(
    () => ({ savedProject, saveError }),
    [savedProject, saveError],
  );
  return { value, progress, saveStatus };
}

type WorkspaceValue = ReturnType<typeof useWorkspaceState>["value"];
const WorkspaceContext = createContext<WorkspaceValue | null>(null);
const OptimizerProgressContext = createContext<number>(0);
const SaveStatusContext = createContext<SaveStatus>({
  savedProject: null,
  saveError: false,
});

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { value, progress, saveStatus } = useWorkspaceState();
  return (
    <WorkspaceContext.Provider value={value}>
      <SaveStatusContext.Provider value={saveStatus}>
        <OptimizerProgressContext.Provider value={progress}>
          {children}
        </OptimizerProgressContext.Provider>
      </SaveStatusContext.Provider>
    </WorkspaceContext.Provider>
  );
}
export function useWorkspace() {
  const state = useContext(WorkspaceContext);
  if (!state) throw Error("WorkspaceProvider is missing");
  return state;
}
export function useOptimizerProgress() {
  return useContext(OptimizerProgressContext);
}
export function useSaveStatus() {
  return useContext(SaveStatusContext);
}
