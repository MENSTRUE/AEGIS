import { createHashRouter } from "react-router";
import { AppShell } from "../layouts/AppShell";
import { Landing } from "../pages/Landing";
import { Onboarding } from "../pages/Onboarding";
import { Overview } from "../pages/Overview";
import { SecurityLab } from "../pages/SecurityLab";
import { Policies } from "../pages/Policies";
import { Approvals } from "../pages/Approvals";
import { AuditLogs } from "../pages/AuditLogs";
import { WorkspacePages } from "../pages/WorkspacePages";

export const router = createHashRouter([
  { path: "/", Component: Landing },
  { path: "/onboarding", Component: Onboarding },
  {
    path: "/app",
    Component: AppShell,
    children: [
      { index: true, Component: Overview },
      { path: "lab", Component: SecurityLab },
      { path: "policies", Component: Policies },
      { path: "approvals", Component: Approvals },
      { path: "audit", Component: AuditLogs },
      { path: ":section", Component: WorkspacePages },
    ],
  },
]);
