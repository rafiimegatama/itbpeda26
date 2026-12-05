"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { HealthBadge, ProgressBar } from "@/components/status";
import { HealthControl } from "@/components/workspace/health-control";
import { TaskPanel, type TaskDTO } from "@/components/workspace/task-panel";
import { MilestonePanel, type MilestoneDTO } from "@/components/workspace/milestone-panel";
import { RaidPanel, type RaidDTO } from "@/components/workspace/raid-panel";
import { DecisionPanel, type DecisionDTO } from "@/components/workspace/decision-panel";
import { StakeholderPanel, type AssignmentDTO } from "@/components/workspace/stakeholder-panel";

type Props = {
  code: string;
  projectId: string;
  health: string;
  progress: number;
  counts: { tasks: number; milestones: number; raid: number; decisions: number };
  tasks: TaskDTO[];
  milestones: MilestoneDTO[];
  raid: RaidDTO[];
  decisions: DecisionDTO[];
  assignments: AssignmentDTO[];
  stakeholders: { id: string; name: string }[];
  taskOptions: { id: string; title: string }[];
};

const TABS = ["Overview", "Tasks", "Milestones", "RAID", "Decisions", "Stakeholders"] as const;

export function WorkspaceTabs(props: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");

  return (
    <div className="space-y-4">
      <div className="flex gap-1 overflow-x-auto border-b border-[var(--border)]">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "shrink-0 border-b-2 px-4 py-2 text-sm transition-colors",
              tab === t
                ? "border-[var(--accent)] text-[var(--accent)]"
                : "border-transparent text-muted hover:text-cloud-white",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <HealthBadge health={props.health} />
            <div className="w-48"><ProgressBar value={props.progress} /></div>
            <span className="font-mono text-sm text-muted">{props.progress}%</span>
          </div>
          <HealthControl code={props.code} health={props.health} progress={props.progress} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Tasks", value: props.counts.tasks },
              { label: "Milestones", value: props.counts.milestones },
              { label: "RAID", value: props.counts.raid },
              { label: "Decisions", value: props.counts.decisions },
            ].map((c) => (
              <div key={c.label} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
                <p className="text-xs text-muted">{c.label}</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-cloud-white">{c.value}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "Tasks" && (
        <TaskPanel tasks={props.tasks} projectId={props.projectId} stakeholders={props.stakeholders} taskOptions={props.taskOptions} />
      )}
      {tab === "Milestones" && <MilestonePanel milestones={props.milestones} projectId={props.projectId} />}
      {tab === "RAID" && <RaidPanel items={props.raid} projectId={props.projectId} stakeholders={props.stakeholders} />}
      {tab === "Decisions" && <DecisionPanel decisions={props.decisions} projectId={props.projectId} />}
      {tab === "Stakeholders" && (
        <StakeholderPanel projectId={props.projectId} assignments={props.assignments} allStakeholders={props.stakeholders} />
      )}
    </div>
  );
}
