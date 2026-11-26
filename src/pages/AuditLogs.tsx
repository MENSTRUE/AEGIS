import {useEffect, useState} from 'react';
import {AlertTriangle, Download, RefreshCw} from 'lucide-react';
import {usePrototype} from '../store/PrototypeStore';
import {PageTitle} from './Overview';
import {downloadJson} from './SecurityLab';
import {api, type AuditEvent} from '../api/client';
import {Status} from '../components/Brand';

export function AuditLogs() {
  const {events: localEvents} = usePrototype();
  const [backendEvents, setBackendEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [backendAvailable, setBackendAvailable] = useState(false);
  const [q, setQ] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('All');

  async function fetchBackend() {
    setLoading(true);
    try {
      const evts = await api.listAudit(200);
      setBackendEvents(evts);
      setBackendAvailable(true);
    } catch {
      setBackendAvailable(false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchBackend(); }, []);

  // Backend events take priority when available
  const isLive = backendAvailable && backendEvents.length > 0;

  // Normalize for display
  interface DisplayEvent {
    id: string;
    time: string;
    agent: string;
    action: string;
    decision: string;
    explanation: string;
    severity: string;
    run_id: string | null;
    raw: unknown;
  }

  const displayEvents: DisplayEvent[] = isLive
    ? backendEvents.map(e => ({
        id: e.id,
        time: e.timestamp,
        agent: e.agent_name,
        action: e.action ?? e.event_type,
        decision: e.decision ?? e.event_type,
        explanation: e.explanation,
        severity: e.severity,
        run_id: e.run_id,
        raw: e,
      }))
    : localEvents.map(e => ({
        id: e.id,
        time: e.time,
        agent: e.agent,
        action: e.tool,
        decision: e.decision,
        explanation: e.summary,
        severity: e.severity,
        run_id: null,
        raw: e,
      }));

  const filtered = displayEvents.filter(e =>
    JSON.stringify(e).toLowerCase().includes(q.toLowerCase()) &&
    (decisionFilter === 'All' || e.decision.toLowerCase() === decisionFilter.toLowerCase())
  );

  function csv() {
    const cols = ['id', 'time', 'agent', 'action', 'decision', 'explanation', 'severity'] as const;
    const text = [cols.join(','), ...filtered.map(e =>
      cols.map(k => '"' + String(e[k as keyof typeof e]).replace(/"/g, '""') + '"').join(',')
    )].join('\n');
    const u = URL.createObjectURL(new Blob([text], {type: 'text/csv'}));
    const a = document.createElement('a');
    a.href = u;
    a.download = 'aegis-audit.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }

  const decisionTone = (d: string): 'success' | 'danger' | 'warning' | 'info' | 'muted' => {
    if (d === 'allow') return 'success';
    if (d === 'deny' || d === 'contain') return 'danger';
    if (d === 'require_approval') return 'warning';
    if (d === 'inspect') return 'info';
    return 'muted';
  };

  return (
    <>
      <PageTitle
        title="Audit Trail"
        subtitle={isLive ? `${backendEvents.length} backend events` : 'Local session events'}
      >
        <button className="button button-secondary" onClick={fetchBackend} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
        </button>
        <button className="button button-secondary" onClick={csv}><Download size={14} /> CSV</button>
        <button className="button button-secondary" onClick={() => downloadJson('aegis-audit.json', filtered)}><Download size={14} /> JSON</button>
      </PageTitle>

      {!backendAvailable && (
        <div className="info-strip warning-strip">
          <AlertTriangle size={15} /> Backend offline — showing local session events only.
        </div>
      )}

      <section className="card v2-panel">
        <div className="v2-actions" style={{flexWrap: 'wrap', gap: 8}}>
          <input
            placeholder="Search events…"
            value={q}
            onChange={e => setQ(e.target.value)}
            style={{flexGrow: 1, minWidth: 200}}
          />
          <select value={decisionFilter} onChange={e => setDecisionFilter(e.target.value)}>
            {['All', 'allow', 'deny', 'contain', 'inspect', 'require_approval'].map(x => (
              <option key={x} value={x}>{x}</option>
            ))}
          </select>
        </div>

        {!filtered.length && <p className="muted-copy">No matching events.</p>}

        {filtered.map(e => (
          <details key={e.id} className="audit-entry">
            <summary>
              <span className="mono">{e.action}</span>
              <Status tone={decisionTone(e.decision)}>{e.decision}</Status>
              <span className="muted-copy">{e.agent}</span>
              <span className="muted-copy" style={{marginLeft: 'auto'}}>
                {new Date(e.time).toLocaleTimeString()}
              </span>
            </summary>
            <div className="audit-detail">
              <p>{e.explanation}</p>
              {e.run_id && <p className="mono">run_id: {e.run_id}</p>}
              <pre className="json-view">{JSON.stringify(e.raw, null, 2)}</pre>
            </div>
          </details>
        ))}
      </section>
    </>
  );
}
