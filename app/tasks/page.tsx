import { listTasks } from "@/lib/services/task";
import { TaskPanel } from "@/components/workspace/task-panel";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const tasks = await listTasks({});
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-cloud-white">Task Tracker</h1>
      <p className="text-sm text-muted">All tasks across projects. Add or edit tasks inside a project workspace.</p>
      <TaskPanel
        tasks={tasks.map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status,
          ownerName: t.owner?.name ?? null,
          dueDateISO: t.dueDate ? t.dueDate.toISOString() : null,
          dependsOnTitle: t.dependsOn?.title ?? null,
          projectCode: t.project.code,
        }))}
        stakeholders={[]}
        taskOptions={[]}
      />
    </div>
  );
}
