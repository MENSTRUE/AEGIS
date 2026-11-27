import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import {
  Bell,
  ChevronLeft,
  Database,
  FileClock,
  FlaskConical,
  Gauge,
  Library,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  TrendingUp,
  UserCheck,
  X,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Brand, Status } from "../components/Brand";
import { DEMO_ONLY } from "../api/client";
import { usePrototype } from "../store/PrototypeStore";

const nav: Array<[string, string, LucideIcon]> = [
  ["Overview", "/app", Gauge],
  ["Security Lab", "/app/lab", FlaskConical],
  ["Adaptive Defense", "/app/defense", Zap],
  ["Scenario Library", "/app/scenarios", Library],
  ["Policy Engine", "/app/policies", SlidersHorizontal],
  ["Approvals", "/app/approvals", UserCheck],
  ["Evaluation", "/app/evaluation", TrendingUp],
  ["Audit Trail", "/app/audit", FileClock],
  ["Architecture", "/app/architecture", Database],
];

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const { theme, toggleTheme, runs } = usePrototype();
  const location = useLocation();
  const current =
    nav.find((item) => item[1] === location.pathname)?.[0] ??
    (location.pathname.includes("settings") ? "Settings" : "AEGIS");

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
              {label === "Approvals" && !collapsed && runs.filter((r) => r.pending).length > 0 && (
                <b>{runs.filter((r) => r.pending).length}</b>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="side-bottom">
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
            <Status tone="info">{DEMO_ONLY ? "Browser demo" : "Local sandbox"}</Status>
            <button className="icon-button" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <NavLink className="icon-button" to="/app/approvals" aria-label="Approvals">
              <Bell size={17} />
            </NavLink>
            <NavLink className="icon-button" to="/app/settings" aria-label="Settings">
              <Settings size={17} />
            </NavLink>
          </div>
        </header>
        <main className="page">
          {DEMO_ONLY && <div className="release-demo-note" role="note"><strong>Public browser demo.</strong> Synthetic local scenarios and recorded benchmark evidence only. Live Ollama, SQLite persistence and backend operations require the local installation.</div>}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
