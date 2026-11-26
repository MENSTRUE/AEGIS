import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import {
  Activity,
  AlertTriangle,
  Bell,
  BookOpen,
  Bot,
  ChevronLeft,
  Database,
  FileClock,
  FlaskConical,
  Gauge,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  UserCheck,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Brand, Status } from "../components/Brand";
import { usePrototype } from "../store/PrototypeStore";

const nav: Array<[string, string, LucideIcon]> = [
  ["Overview", "/app", Gauge],
  ["Agent Workspace", "/app/agents", Bot],
  ["Live Monitor", "/app/monitor", Activity],
  ["Security Lab", "/app/lab", FlaskConical],
  ["Incident Center", "/app/incidents", AlertTriangle],
  ["Policy Engine", "/app/policies", SlidersHorizontal],
  ["Approvals", "/app/approvals", UserCheck],
  ["Benchmark", "/app/benchmark", ShieldCheck],
  ["Audit Logs", "/app/audit", FileClock],
  ["Data Sources", "/app/data", Database],
];

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const { theme, toggleTheme, runs } = usePrototype();
  const location = useLocation();
  const current =
    nav.find((item) => item[1] === location.pathname)?.[0] ||
    (location.pathname.includes("docs")
      ? "Documentation"
      : location.pathname.includes("settings")
        ? "Settings"
        : "Security Overview");

  return (
    <div className={`app-shell ${collapsed ? "sidebar-collapsed" : ""}`}>
      <aside className={`sidebar ${mobile ? "mobile-open" : ""}`}>
        <div className="sidebar-head">
          <Brand compact={collapsed} />
          <button
            className="icon-button desktop-only"
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Collapse sidebar"
          >
            <ChevronLeft size={16} />
          </button>
          <button className="icon-button mobile-close" onClick={() => setMobile(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="workspace-card">
          <span className="workspace-icon">AL</span>
          {!collapsed && (
            <span>
              <strong>AEGIS Lab</strong>
              <small>Demonstration workspace</small>
            </span>
          )}
        </div>
        <nav className="side-nav" aria-label="Application">
          {nav.map(([label, path, Icon]) => (
            <NavLink
              key={path}
              end={path === "/app"}
              to={path}
              onClick={() => setMobile(false)}
              title={label}
            >
              <Icon size={18} />
              {!collapsed && <span>{label}</span>}
              {label === "Approvals" && !collapsed && <b>{runs.filter(r=>r.pending).length}</b>}
            </NavLink>
          ))}
        </nav>
        <div className="side-bottom">
          <NavLink to="/app/docs">
            <BookOpen size={18} />
            {!collapsed && <span>Documentation</span>}
          </NavLink>
          <NavLink to="/app/settings">
            <Settings size={18} />
            {!collapsed && <span>Settings</span>}
          </NavLink>
          {!collapsed && (
            <div className="prototype-note">
              <ShieldCheck size={16} />
              <span>
                <strong>Controlled prototype</strong>
                <small>Synthetic data · Local only</small>
              </span>
            </div>
          )}
        </div>
      </aside>
      {mobile && (
        <button
          className="mobile-overlay"
          onClick={() => setMobile(false)}
          aria-label="Close navigation"
        />
      )}
      <div className="app-main">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobile(true)}>
            <Menu size={20} />
          </button>
          <div className="breadcrumbs">
            <span>AEGIS Lab</span>
            <i>/</i>
            <strong>{current}</strong>
          </div>
          <div className="top-actions">
            <NavLink className="button button-secondary" to="/app/audit"><Search size={15}/> Search logs</NavLink>
            <Status tone="info">Local sandbox</Status>
            <button className="icon-button" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <NavLink className="icon-button" to="/app/approvals" aria-label="Approvals"><Bell size={17}/></NavLink>
            <NavLink className="icon-button" to="/app/settings" aria-label="Settings"><Settings size={17}/></NavLink>
          </div>
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
