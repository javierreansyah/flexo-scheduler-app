import { ColorCatalog } from "../color-catalog";
import { inkCostMatrix } from "@/lib/ink-costs";
import { transitionTimes } from "@/lib/transition-times";
import { useWorkspace } from "./workspace-context";
export function ColorsPanel() {
  const { update, ready, busy, physicalLocked, colors, usedColors } =
    useWorkspace();
  return (
    <ColorCatalog
      colors={colors}
      used={usedColors}
      locked={physicalLocked}
      disabled={physicalLocked || busy || !ready}
      onChange={(next) => {
        const idsChanged =
          next.length !== colors.length ||
          next.some((c, i) => c.id !== colors[i].id);
        const ids = idsChanged
          ? ["empty", ...next.map((c) => String(c.id))]
          : null;
        update((p) => ({
          ...p,
          colors: next,
          ...(ids
            ? {
                snapshot: {
                  ...p.snapshot,
                  ink_costs: inkCostMatrix(ids, p.snapshot.ink_costs),
                  ...(p.snapshot.transition_times
                    ? { transition_times: transitionTimes(ids, p.snapshot) }
                    : {}),
                },
              }
            : {}),
        }));
      }}
    />
  );
}
