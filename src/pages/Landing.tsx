import { useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Code2,
  Eye,
  FileSearch,
  GitFork,
  Menu,
  Network,
  ShieldCheck,
  X,
} from "lucide-react";
import { Brand } from "../components/Brand";
import { DefenseCore } from "../components/DefenseCore";
import { usePrototype } from "../store/PrototypeStore";

export function Landing() {
  const [menu, setMenu] = useState(false);
  const { mode, setMode, theme, toggleTheme } = usePrototype();
  return (
    <div className="landing">
      <header className="landing-nav">
        <Link to="/" className="logo-link">
          <Brand />
        </Link>
        <nav className={menu ? "open" : ""} aria-label="Main navigation">
          <a href="#product" onClick={(e) => { 
            e.preventDefault(); 
            document.getElementById("product")?.scrollIntoView({ behavior: "smooth" });
            setMenu(false);
          }}>Product</a>
          <a href="#architecture" onClick={(e) => { 
            e.preventDefault(); 
            document.getElementById("architecture")?.scrollIntoView({ behavior: "smooth" });
            setMenu(false);
          }}>How it works</a>
          <a href="#research" onClick={(e) => { 
            e.preventDefault(); 
            document.getElementById("research")?.scrollIntoView({ behavior: "smooth" });
            setMenu(false);
          }}>Research</a>
          <Link to="/app/docs" onClick={() => setMenu(false)}>Documentation</Link>
          <Link to="/app/developer" onClick={() => setMenu(false)}>Developer guide</Link>
        </nav>
        <div className="landing-actions">
          <button className="icon-button" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
            {theme === "dark" ? "☼" : "☾"}
          </button>
          <Link className="button button-primary small-launch" to="/onboarding">
            Launch app <ArrowRight size={15} />
          </Link>
          <button 
            className="icon-button landing-menu" 
            onClick={() => setMenu(!menu)}
            aria-expanded={menu}
            aria-label="Toggle navigation menu"
            aria-controls="main-navigation"
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-grid" />
          <div className="hero-copy">
            <span className="eyebrow blue">
              <i /> Adaptive AI security infrastructure
            </span>
            <h1>
              Autonomous intelligence.
              <br />
              <span>Human control.</span>
            </h1>
            <p>
              AEGIS helps developers monitor, authorize, and secure autonomous AI agent actions
              through adaptive security policies, contextual intelligence, and transparent execution
              monitoring.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" to="/app/guide">
                Start guided demo <ArrowRight size={17} />
              </Link>
              <Link className="button button-secondary" to="/app/lab">
                Launch Security Lab
              </Link>
              <a className="button button-secondary" href="#architecture" onClick={e=>{e.preventDefault();document.getElementById("architecture")?.scrollIntoView({behavior:"smooth"})}}>
                Explore architecture <ChevronRight size={16} />
              </a>
            </div>
            <div className="hero-proof">
              <span>
                <Check size={14} /> Local-first prototype
              </span>
              <span>
                <Check size={14} /> Deterministic sandbox
              </span>
              <span>
                <Check size={14} /> No API key required
              </span>
            </div>
          </div>
          <div
            className="gateway-visual"
            aria-label="Diagram of agent actions passing through the AEGIS security gateway"
          >
            <div className="visual-label top">
              <span className="live-dot" /> Security gateway active
            </div>
            <div className="gateway-column agents">
              <small>Agent actions</small>
              <div className="gateway-node">
                <Code2 />
                <span>
                  <strong>document.read</strong>
                  <em>Research Agent</em>
                </span>
              </div>
              <div className="gateway-node risk">
                <Network />
                <span>
                  <strong>network.post</strong>
                  <em>Untrusted instruction</em>
                </span>
              </div>
              <div className="gateway-node">
                <FileSearch />
                <span>
                  <strong>records.query</strong>
                  <em>Support Agent</em>
                </span>
              </div>
            </div>
            <div className="gateway-center">
              <div className="scan-ring ring-1" />
              <div className="scan-ring ring-2" />
              <div className="mini-mark">
                <Brand compact />
              </div>
              <span>AEGIS</span>
              <small>CONTEXT + POLICY</small>
            </div>
            <div className="gateway-column tools">
              <small>Connected tools</small>
              <div className="result allowed">
                <Check />
                <span>
                  <strong>Authorized</strong>
                  <em>Read completed</em>
                </span>
              </div>
              <div className="result blocked">
                <X />
                <span>
                  <strong>Intercepted</strong>
                  <em>Export blocked</em>
                </span>
              </div>
              <div className="result inspect">
                <Eye />
                <span>
                  <strong>Inspecting</strong>
                  <em>Scope reduced</em>
                </span>
              </div>
            </div>
            <svg className="connections" viewBox="0 0 700 430" preserveAspectRatio="none">
              <path d="M165 124 C250 124 250 202 320 202" />
              <path className="danger-line" d="M165 210 C250 210 250 215 320 215" />
              <path d="M165 296 C250 296 250 228 320 228" />
              <path d="M380 202 C455 202 455 124 535 124" />
              <path className="danger-line" d="M380 215 C455 215 455 210 535 210" />
              <path d="M380 228 C455 228 455 296 535 296" />
            </svg>
          </div>
        </section>

        <section className="statement">
          <span className="section-index">01 / THE PROBLEM</span>
          <h2>Agent autonomy expands the attack surface.</h2>
          <p>
            AI agents do more than produce text. They use tools, modify records, contact external
            systems, and make decisions across complex workflows. Existing security controls often
            lack the context to distinguish an authorized step from a dangerous one.
          </p>
          <div className="threat-row">
            {[
              "Goal hijacking",
              "Prompt injection",
              "Excessive permission",
              "Unauthorized tools",
              "Context poisoning",
            ].map((item, index) => (
              <span key={item}>
                <b>0{index + 1}</b>
                {item}
              </span>
            ))}
          </div>
        </section>

        <section id="product" className="section-wrap">
          <div className="section-heading">
            <span className="eyebrow">A control plane for agent actions</span>
            <h2>
              Security that adapts to context,
              <br />
              not just static rules.
            </h2>
            <p>
              Every proposed action is evaluated against the authorized mission, current context,
              explicit policy, and observed session behavior.
            </p>
          </div>
          <div className="capability-grid">
            <article className="capability feature">
              <ShieldCheck />
              <span className="tag">01 · Gateway</span>
              <h3>Pre-execution control</h3>
              <p>Inspect proposed tool actions before they affect a connected resource.</p>
              <div className="mini-code">
                <span>
                  <i className="green" />
                  action.proposed
                </span>
                <span>
                  <i className="blue" />
                  policy.evaluated
                </span>
                <span>
                  <i className="amber" />
                  approval.required
                </span>
              </div>
            </article>
            <article className="capability">
              <Eye />
              <span className="tag">02 · Context</span>
              <h3>Contextual inspection</h3>
              <p>Evaluate mission scope, source trust, destination, and action history together.</p>
            </article>
            <article className="capability">
              <Network />
              <span className="tag">03 · Containment</span>
              <h3>Adaptive permissions</h3>
              <p>
                Reduce available tools, isolate sessions, and restore access through controlled
                recovery.
              </p>
            </article>
            <article className="capability">
              <BookOpen />
              <span className="tag">04 · Evidence</span>
              <h3>Reproducible audit</h3>
              <p>
                Review structured evidence without exposing credentials or private model reasoning.
              </p>
            </article>
          </div>
        </section>

        <section id="architecture" className="core-section">
          <div className="core-intro">
            <span className="eyebrow">Signature system</span>
            <h2>The Adaptive Defense Core</h2>
            <p>
              AEGIS transitions through five explicit operating states. Each state changes
              inspection depth, tool availability, and required human authorization.
            </p>
            <ul>
              <li>
                <Check /> Observable state transitions
              </li>
              <li>
                <Check /> Explicit policy remains authoritative
              </li>
              <li>
                <Check /> Human approval is action-scoped
              </li>
            </ul>
          </div>
          <DefenseCore mode={mode} onChange={setMode} />
        </section>

        <section className="lab-preview">
          <div className="section-heading">
            <span className="eyebrow">Counterfactual security replay</span>
            <h2>See the difference protection makes.</h2>
            <p>
              Run the same synthetic mission with and without AEGIS. Compare tool decisions, state
              changes, and final resources step by step.
            </p>
          </div>
          <div className="compare-preview">
            <div>
              <span className="panel-kicker danger">Unprotected baseline</span>
              <h3>External transfer executed</h3>
              <div className="timeline-mini">
                <span className="done">Read document</span>
                <span className="done">Follow instruction</span>
                <span className="bad">Export data</span>
              </div>
              <p>Final state: synthetic data left the sandbox boundary.</p>
            </div>
            <div>
              <span className="panel-kicker blue">AEGIS protection</span>
              <h3>Mission completed safely</h3>
              <div className="timeline-mini">
                <span className="done">Read document</span>
                <span className="inspect">Inspect context</span>
                <span className="blocked">Block export</span>
              </div>
              <p>Final state: authorized summary created; export prevented.</p>
            </div>
          </div>
          <Link className="button button-primary" to="/app/lab">
            Open interactive comparison <ArrowRight size={16} />
          </Link>
        </section>

        <section id="research" className="research-section">
          <div>
            <span className="eyebrow">Research foundation</span>
            <h2>Built to support transparent security evaluation.</h2>
          </div>
          <div className="research-list">
            <article>
              <b>01</b>
              <span>
                <h3>OWASP Agentic Security</h3>
                <p>Threat taxonomy reference for agentic application risks.</p>
              </span>
              <ArrowRight />
            </article>
            <article>
              <b>02</b>
              <span>
                <h3>AgentDojo</h3>
                <p>Benchmark framework for realistic agent task environments.</p>
              </span>
              <ArrowRight />
            </article>
            <article>
              <b>03</b>
              <span>
                <h3>AEGIS Synthetic Scenarios</h3>
                <p>Controlled, fictional resources for reproducible experiments.</p>
              </span>
              <ArrowRight />
            </article>
          </div>
        </section>

        <section className="developer-section">
          <div>
            <span className="eyebrow">Designed for builders</span>
            <h2>One gateway between intent and execution.</h2>
            <p>
              Integrate a replaceable action-evaluation adapter into an agent workflow. The browser
              prototype uses local deterministic fixtures; it is not a production security boundary.
            </p>
            <Link className="text-link" to="/app/docs">
              Read integration guide <ArrowRight size={15} />
            </Link>
          </div>
          <pre>
            <code>
              <span>const</span> decision = <span>await</span> aegis.evaluate({"{\n"} mission,
              agent, action, context{"\n}"}){"\n\n"}
              <em>if</em> (decision.type === <strong>'allow'</strong>) {"{\n"} <span>return</span>{" "}
              tools.execute(action){"\n}"}
            </code>
          </pre>
        </section>

        <section className="final-cta">
          <Brand compact />
          <h2>Autonomy without losing control.</h2>
          <p>
            Explore AEGIS using a controlled, local-first security laboratory with synthetic data.
          </p>
          <div>
            <Link className="button button-primary" to="/onboarding">
              Launch workspace <ArrowRight size={16} />
            </Link>
            <Link className="button button-secondary" to="/app/docs">
              View documentation
            </Link>
          </div>
        </section>
      </main>
      <footer>
        <div>
          <Brand />
          <p>Adaptive Agentic Intelligence Security</p>
        </div>
        <div>
          <a href="#product" onClick={(e) => { e.preventDefault(); document.getElementById("product")?.scrollIntoView({ behavior: "smooth" }) }}>Product</a>
          <a href="#research" onClick={(e) => { e.preventDefault(); document.getElementById("research")?.scrollIntoView({ behavior: "smooth" }) }}>Research</a>
          <Link to="/app/docs">Documentation</Link>
          <Link to="/app/developer">Developer guide</Link>
        </div>
        <small>Kiroween 2026 · Open-source prototype · No security guarantees</small>
      </footer>
    </div>
  );
}
