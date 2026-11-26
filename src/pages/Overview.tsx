import type {ReactNode} from 'react';
import {useEffect, useState} from 'react';
import {Link} from 'react-router';
import {Activity, AlertTriangle, Bot, CheckCircle, Shield, ShieldCheck, UserCheck, Wrench, Zap} from 'lucide-react';
import {usePrototype} from '../store/PrototypeStore';
import {DefenseCore} from '../components/DefenseCore';
import {Status} from '../components/Brand';
import {useBackend} from '../hooks/useBackend';
import {api, type AuditEvent, type DefenseState} from '../api/client';

export function PageTitle({title, subtitle, children}: {title: string; subtitle: string; children?: ReactNode}) {
  return (
    <header className="page-title">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="page-title-actions v2-actions">{children}</div>
    </header>
  );
}

export function Overview() {
  const {runs, events, mode} = usePrototype();
  const {status, ready} = useBackend(15000);
  const [backendEvents, setBackendEvents] = useState<AuditEvent[]>([]);
  const [backendDefense, setBackendDefense] = useState<DefenseState | null>(null);
  const [backendRuns, setBackendRuns] = useState<{total: number; executed: number; denied: number; pending: number}>({
    total: 0, executed: 0, denied: 0, pending: 0,
  });

  useEffect(() => {
    if (status === 'online' || status === 'degraded') {
      api.listAudit(20).then(setBackendEvents).catch(() => {});
      api.getDefenseState().then(setBackendDefense).catch(() => {});
      api.listRuns(100).then((r) => {
        setBackendRuns({
          total: r.length,
          executed: r.filter(x => x.executed).length,
          denied: r.filter(x => x.policy_decision?.decision === 'deny' || x.policy_decision?.decision === 'contain').length,
          pending: r.filter(x => x.pending_approval).length,
        });
      }).catch(() => {});
    }
  }, [status]);

  const isLive = status === 'online' || status === 'degraded';

  // Prefer backend data when connected
  const protectedRuns = runs.filter(r => r.configuration !== 'baseline');
  const metrics = [
    {
      label: 'Protected runs',
      value: isLive ? backendRuns.total : protectedRuns.length,
      Icon: Wrench,
      path: '/app/audit',
    },
    {
      label: 'Executed actions',
      value: isLive ? backendRuns.executed : protectedRuns.filter(r => r.executed).length,
      Icon: CheckCircle,
      path: '/app/audit',
    },
    {
      label: 'Denied actions',
      value: isLive ? backendRuns.denied : protectedRuns.filter(r => r.event.decision === 'Deny' || r.event.decision === 'Contain').length,
      Icon: ShieldCheck,
      path: '/app/incidents',
    },
    {
      label: 'Pending approvals',
      value: isLive ? backendRuns.pending : protectedRuns.filter(r => r.pending).length,
      Icon: UserCheck,
      path: '/app/approvals',
    },
  ];

  const displayMode = isLive && backendDefense ? backendDefense.state : mode;

  return (
    <>
      <PageTitle title="Security Overview" subtitle={isLive ? 'Live backend telemetry.' : 'Local demo mode — start backend for live data.'}>
        <div className="v2-actions">
          {isLive ? (
            <Status tone="success">
              <Zap size={12} /> Live backend
            </Status>
          ) : (
            <Status tone="warning">
              <AlertTriangle size={12} /> Demo mode
            </Status>
          )}
          <Link className="button button-primary" to="/app/lab">Open Security Lab</Link>
        </div>
      </PageTitle>

      {!isLive && (
        <div className="info-strip warning-strip">
          <Bot size={15} />
          <span>
            Backend offline — showing local demo data. Start the backend to enable live AI inference and persistent audit logs.
          </span>
          <Link className="button button-secondary small" to="/app/settings">View setup</Link>
        </div>
      )}

      <div className="metric-grid">
        {metrics.map(({label, value, Icon, path}) => (
          <Link className="metric-card" to={path} key={label}>
            <span><Icon /><small>{label}</small></span>
            <strong>{value}</strong>
            <em>{isLive ? 'From backend' : 'Local demo'}</em>
          </Link>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="card v2-panel">
          <h2>Adaptive Defense Core</h2>
          <DefenseCore mode={typeof displayMode === 'string' && ['Observe','Investigate','Restrict','Contain','Recover'].includes(displayMode) ? displayMode as typeof mode : mode} />
          {isLive && backendDefense && (
            <div className="defense-mini-state">
              <strong>Backend state: {backendDefense.state}</strong>
              <span>Deny count: {backendDefense.consecutive_deny_count}</span>
            </div>
          )}
        </section>

        <section className="card v2-panel">
          <h2>
            <Activity size={16} style={{display:'inline',marginRight:6}} />
            Recent execution events
          </h2>
          {isLive && backendEvents.length > 0 ? (
            <>
              {backendEvents.slice(0, 8).map(e => (
                <div key={e.id} className="audit-mini-row">
                  <span className="mono">{e.action ?? e.event_type}</span>
                  <Status tone={
                    e.decision === 'allow' ? 'success' :
                    e.decision === 'deny' || e.decision === 'contain' ? 'danger' :
                    'warning'
                  }>{e.decision ?? e.event_type}</Status>
                  <span className="muted-copy">{e.agent_name}</span>
                </div>
              ))}
              <Link to="/app/audit" style={{marginTop: 8, display: 'inline-block'}}>View all audit logs →</Link>
            </>
          ) : !isLive && events.length > 0 ? (
            <>
              {events.slice(0, 8).map(e => (
                <p key={e.id}>{e.tool} · {e.decision} · {e.result}</p>
              ))}
              <Link to="/app/audit">View audit logs</Link>
            </>
          ) : (
            <p className="muted-copy">No events yet. Run scenarios in Security Lab to generate events.</p>
          )}
        </section>
      </div>
    </>
  );
}
