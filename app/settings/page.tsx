import { ModulePlaceholder } from "@/components/module-placeholder";

export default function Page() {
  return (
    <ModulePlaceholder
      title="Settings & Integrations"
      phase={6}
      description="Approval policy, Excel import/export, SharePoint/Graph readiness (NOT_CONNECTED until real credentials succeed — no simulated sync), users and roles."
    />
  );
}
