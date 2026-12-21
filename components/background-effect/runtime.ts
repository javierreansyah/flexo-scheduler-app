import type { RefObject } from "react";
import {
  checkSequences,
  stepAnimations,
  type ActiveAnimation,
} from "./animation-engine";
import { createGridRenderer, type GridRenderer } from "./renderer";
import type { BackgroundState } from "./runtime-state";
import type { GridBackgroundConfig, GridBackgroundProps } from "./types";

export type RuntimeOptions = Pick<GridBackgroundProps, "sequences">;

/** Schedules at most 20 draws/second; an unchanged, offscreen, or hidden canvas sleeps. */
export function createBackgroundRuntime(
  canvas: HTMLCanvasElement,
  container: HTMLDivElement,
  state: BackgroundState,
  config: RefObject<GridBackgroundConfig>,
  options: RefObject<RuntimeOptions>,
) {
  const FRAME_INTERVAL = 1000 / 20;
  const animations: ActiveAnimation[] = [];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let renderer: GridRenderer | null = null;
  let raf: number | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastFrame = -Infinity;
  let lastSequenceCheck = performance.now();
  let visible = true;
  let disposed = false;
  let contextLost = false;

  function stop() {
    if (raf !== null) cancelAnimationFrame(raf);
    if (timer !== null) clearTimeout(timer);
    raf = timer = null;
    lastFrame = -Infinity;
  }

  function canRun() {
    return (
      !disposed &&
      !contextLost &&
      visible &&
      !document.hidden &&
      renderer !== null
    );
  }

  function wake() {
    if (!canRun() || raf !== null) return;
    if (timer !== null) clearTimeout(timer);
    timer = null;
    const delay = Math.max(0, FRAME_INTERVAL - (performance.now() - lastFrame));
    if (delay > 0) {
      timer = setTimeout(() => {
        timer = null;
        if (canRun()) raf = requestAnimationFrame(frame);
      }, delay);
    } else raf = requestAnimationFrame(frame);
  }

  function invalidate() {
    state.needsRender = true;
    wake();
  }

  function onWindowResize() {
    // Also refresh the backing buffer when zoom or device pixel ratio changes.
    resize(container.clientWidth, container.clientHeight);
  }

  function resize(width: number, height: number) {
    state.containerWidth = width;
    state.containerHeight = height;
    renderer?.resize(width, height, config.current.gridCellSizePx);
    invalidate();
  }

  function frame(time: number) {
    raf = null;
    if (!canRun()) return;
    const elapsed = Number.isFinite(lastFrame)
      ? Math.min(time - lastFrame, 100)
      : 0;
    lastFrame = time;
    const timeSpeed = reducedMotion.matches
      ? 0
      : (options.current.sequences?.timeSpeed ?? 0);
    if (timeSpeed) config.current.time += (elapsed / 1000) * timeSpeed;
    if (!reducedMotion.matches) {
      lastSequenceCheck = checkSequences(
        options.current.sequences,
        time,
        lastSequenceCheck,
        animations,
        config.current,
      );
    }
    const animated = stepAnimations(animations, time, config.current);
    if (
      (state.needsRender || animated || timeSpeed) &&
      state.containerWidth > 0 &&
      state.containerHeight > 0
    ) {
      renderer!.resize(
        state.containerWidth,
        state.containerHeight,
        config.current.gridCellSizePx,
      );
      renderer!.draw(config.current);
      state.needsRender = false;
    }
    if (animations.length > 0 || state.needsRender || timeSpeed) {
      // A zero-size canvas is woken by ResizeObserver when it has a drawable area.
      if (state.containerWidth > 0 && state.containerHeight > 0) wake();
    } else if (
      !reducedMotion.matches &&
      (options.current.sequences?.sequences.length ||
        options.current.sequences?.generateEvents)
    ) {
      const delay = Math.max(
        1,
        options.current.sequences.checkInterval -
          (time - lastSequenceCheck) +
          1,
      );
      timer = setTimeout(() => {
        timer = null;
        wake();
      }, delay);
    }
  }

  function initializeRenderer() {
    try {
      renderer = createGridRenderer(canvas, config.current);
      resize(container.clientWidth, container.clientHeight);
    } catch (error) {
      renderer?.dispose();
      renderer = null;
      console.error("Unable to initialize background graphics", error);
    }
  }

  function onContextLost(event: Event) {
    event.preventDefault();
    contextLost = true;
    stop();
    renderer?.dispose();
    renderer = null;
  }

  function onContextRestored() {
    contextLost = false;
    initializeRenderer();
    invalidate();
  }

  function onVisibilityChange() {
    if (document.hidden) stop();
    else {
      invalidate();
    }
  }

  const intersection = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    if (visible) invalidate();
    else stop();
  });
  const sizes = new ResizeObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === container)
        resize(entry.contentRect.width, entry.contentRect.height);
    }
  });
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("resize", onWindowResize, { passive: true });
  intersection.observe(container);
  sizes.observe(container);
  initializeRenderer();

  return {
    sync() {
      if (!options.current.sequences) animations.length = 0;
      renderer?.configure(config.current);
      resize(state.containerWidth, state.containerHeight);
    },
    dispose() {
      disposed = true;
      stop();
      intersection.disconnect();
      sizes.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("resize", onWindowResize);
      renderer?.dispose();
      renderer = null;
    },
  };
}
