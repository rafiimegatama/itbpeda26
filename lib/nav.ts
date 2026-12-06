import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  Flag,
  Inbox,
  FileText,
  ShieldAlert,
  Gavel,
  Network,
  CheckCircle2,
  Presentation,
  History,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Phase in which this module becomes functional (see docs/IMPLEMENTATION_ROADMAP.md). */
  phase: number;
};

/** Navigation tree — see docs/INFORMATION_ARCHITECTURE.md §1. */
export const NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/", icon: LayoutDashboard, phase: 1 },
  { label: "Portfolio", href: "/portfolio", icon: FolderKanban, phase: 1 },
  { label: "Projects", href: "/projects", icon: FolderKanban, phase: 1 },
  { label: "Tasks", href: "/tasks", icon: ListTodo, phase: 2 },
  { label: "Milestones", href: "/milestones", icon: Flag, phase: 2 },
  { label: "Progress Inbox", href: "/inbox", icon: Inbox, phase: 3 },
  { label: "Documents", href: "/documents", icon: FileText, phase: 3 },
  { label: "RAID Register", href: "/raid", icon: ShieldAlert, phase: 2 },
  { label: "Decision Log", href: "/decisions", icon: Gavel, phase: 2 },
  { label: "Enterprise Data Map", href: "/architecture", icon: Network, phase: 4 },
  { label: "Approvals", href: "/approvals", icon: CheckCircle2, phase: 3 },
  { label: "Reports", href: "/reports", icon: Presentation, phase: 5 },
  { label: "Audit Trail", href: "/audit", icon: History, phase: 3 },
  { label: "Settings", href: "/settings", icon: Settings, phase: 6 },
];

/** The four managed projects (see docs/PROJECT_CHARTER.md §6). */
export const PROJECTS = [
  { code: "MDM", name: "Master Data Management" },
  { code: "NDL", name: "New Data Lakehouse" },
  { code: "AIPL", name: "AI Product Line" },
  { code: "MM", name: "Mandiri Melesat" },
] as const;
