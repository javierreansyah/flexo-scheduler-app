import { canOptimize } from "@/lib/can-optimize";
import { commitResult } from "@/lib/horizons";
import type { Project } from "@/lib/model";
import { run } from "@/lib/runner";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
export function useOptimizer(
  project: Project,
  persist: (next: Project) => Promise<void>,
  params: Project["custom"],
  update: Dispatch<SetStateAction<Project>>,
  setError: Dispatch<SetStateAction<string>>,
) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const active = useRef<ReturnType<typeof run> | null>(null);
  const cancelled = useRef(false);
  const projectRef = useRef(project);
  projectRef.current = project;

  useEffect(() => () => active.current?.cancel(), []);
  const optimize = useCallback(async () => {
    const current = projectRef.current;
    if (busy || !canOptimize(current, params)) return;
    cancelled.current = false;
    setError("");
    setBusy(true);
    setProgress(0);
    try {
      const task = run(current.snapshot, params, current.seed, (value) => {
        setProgress(value);
      });
      active.current = task;
      const output = await task.promise;
      const next: Project = {
        ...commitResult(current, output),
        view: projectRef.current.view,
      };
      try {
        await persist(next);
      } catch (error) {
        setError(
          `Result is ready, but autosave failed: ${error}. Export your project.`,
        );
      }
      update(next);
    } catch (e) {
      if (!cancelled.current) setError(String(e));
    } finally {
      setBusy(false);
      active.current = null;
    }
  }, [busy, params, persist, setError, update]);

  const cancel = useCallback(() => {
    cancelled.current = true;
    active.current?.cancel();
  }, []);

  return {
    busy,
    progress,
    optimize,
    cancel,
  };
}
