import { createHashRouter } from "react-router";
import { AppShell } from "../layouts/AppShell";
import { Landing } from "../pages/Landing";
import { Onboarding } from "../pages/Onboarding";
import { Overview } from "../pages/Overview";
import { SecurityLab } from "../pages/SecurityLab";
import { Policies } from "../pages/Policies";
import { Approvals } from "../pages/Approvals";
import { AuditLogs } from "../pages/AuditLogs";
import { AdaptiveDefense } from "../pages/AdaptiveDefense";
import { ScenarioLibrary } from "../pages/ScenarioLibrary";
import { Evaluation } from "../pages/Evaluation";
import { Architecture } from "../pages/Architecture";
import { Settings } from "../pages/Settings";
import { WorkspacePages } from "../pages/WorkspacePages";
import { GuidedDemo } from "../pages/GuidedDemo";
import { Documentation, DeveloperGuide, NotFound } from "../pages/Docs";

export const router = createHashRouter([
  { path: "/", Component: Landing },
  { path: "/onboarding", Component: Onboarding },
  {
    path: "/app",
    Component: AppShell,
    children: [
      { index: true, Component: Overview },
      { path: "lab", Component: SecurityLab },
      { path: "defense", Component: AdaptiveDefense },
      { path: "policies", Component: Policies },
      { path: "approvals", Component: Approvals },
      { path: "audit", Component: AuditLogs },
      { path: "scenarios", Component: ScenarioLibrary },
      { path: "evaluation", Component: Evaluation },
      { path: "architecture", Component: Architecture },
      { path: "guide", Component: GuidedDemo },
      { path: "docs", Component: Documentation },
      { path: "developer", Component: DeveloperGuide },
      { path: "settings", Component: Settings },
      { path: ":section", Component: WorkspacePages },
    ],
  },
  { path: "*", Component: NotFound },
]);
