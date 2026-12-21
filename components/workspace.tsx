import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "./ui/dialog";
import { Tabs, TabsList, TabsPanel, TabsTrigger } from "./ui/tabs";
import { ChangeoversPanel } from "./workspace/changeovers-panel";
import { ColorsPanel } from "./workspace/colors-panel";
import { JobsPanel } from "./workspace/jobs-panel";
import { MachinesPanel } from "./workspace/machines-panel";
import { OptimizerControls } from "./workspace/optimizer-controls";
import { ProjectControls } from "./workspace/project-controls";
import { ProjectPanel } from "./workspace/project-panel";
import { ScheduleResults } from "./workspace/schedule-results";
import { WorkspaceProvider, useWorkspace } from "./workspace/workspace-context";

const INPUT_TABS = [
  { value: "jobs", label: "Jobs" },
  { value: "machines", label: "Machines" },
  { value: "colors", label: "Colors" },
  { value: "changeovers", label: "Changeovers" },
  { value: "project", label: "Project" },
] as const;

function LegacyNotice() {
  return (
    <div className="input-panel-scroll">
      <p className="text-sm text-muted-foreground">
        Inputs unavailable for this legacy checkpoint. Select a current
        checkpoint to continue.
      </p>
    </div>
  );
}

function InputTabs({
  tab,
  onTabChange,
}: {
  tab: string;
  onTabChange: (tab: string) => void;
}) {
  const { ready, unavailable } = useWorkspace();
  return (
    <section className="min-w-0">
      <Tabs value={tab} onValueChange={(value) => onTabChange(String(value))}>
        <TabsList aria-label="Production inputs">
          {INPUT_TABS.map(({ value, label }) => (
            <TabsTrigger key={value} value={value} disabled={!ready}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="input-panels">
          <TabsPanel value="jobs" keepMounted className="h-full">
            {unavailable ? (
              <LegacyNotice />
            ) : (
              <div className="input-panel">
                <JobsPanel />
              </div>
            )}
          </TabsPanel>
          <TabsPanel value="machines" keepMounted className="h-full">
            {unavailable ? (
              <LegacyNotice />
            ) : (
              <div className="input-panel">
                <MachinesPanel />
              </div>
            )}
          </TabsPanel>
          <TabsPanel value="colors" keepMounted className="h-full">
            {unavailable ? (
              <LegacyNotice />
            ) : (
              <div className="input-panel">
                <ColorsPanel />
              </div>
            )}
          </TabsPanel>
          <TabsPanel value="changeovers" keepMounted className="h-full">
            {unavailable ? (
              <LegacyNotice />
            ) : (
              <div className="input-panel">
                <ChangeoversPanel />
              </div>
            )}
          </TabsPanel>
          <TabsPanel value="project" keepMounted className="h-full">
            <div className="input-panel-scroll">
              <ProjectPanel />
            </div>
          </TabsPanel>
        </div>
      </Tabs>
    </section>
  );
}

function WorkspaceContent() {
  const { error, setError, pendingReplace, confirmReplace, cancelReplace } =
    useWorkspace();
  const [tab, setTab] = useState("jobs");
  return (
    <div id="workspace" className="workspace">
      <h2 className="sr-only">Scheduling workspace</h2>
      {error && (
        <div
          className="my-4 flex items-start justify-between gap-4 border border-destructive p-4 text-sm text-destructive"
          role="alert"
        >
          <span>{error}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Dismiss error"
            onClick={() => setError("")}
          >
            <X />
          </Button>
        </div>
      )}
      <div className="editor-layout">
        <InputTabs tab={tab} onTabChange={setTab} />
        <aside className="optimizer min-w-0">
          <ProjectControls />
          <OptimizerControls />
        </aside>
      </div>
      <ScheduleResults />
      <Dialog
        open={pendingReplace !== null}
        onOpenChange={(open) => {
          if (!open) cancelReplace();
        }}
      >
        <DialogContent>
          <DialogTitle>Replace Current Project?</DialogTitle>
          <DialogDescription>
            This replaces your current jobs, settings, and horizon history.
            Export your project first if you want to keep a backup.
          </DialogDescription>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={cancelReplace}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={confirmReplace}
            >
              Replace Project
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function Workspace() {
  return (
    <WorkspaceProvider>
      <WorkspaceContent />
    </WorkspaceProvider>
  );
}
