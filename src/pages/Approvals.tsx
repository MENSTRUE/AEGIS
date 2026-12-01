import {useEffect, useState} from 'react';
import {AlertTriangle, CheckCircle, Clock, RefreshCw, XCircle} from 'lucide-react';
import {usePrototype} from '../store/PrototypeStore';
import {PageTitle} from './Overview';
import {RunCard} from './SecurityLab';
import {api, type ApprovalRecord} from '../api/client';
import {Status} from '../components/Brand';

function ApprovalCard({approval, onResolve}: {approval: ApprovalRecord; onResolve: () => void}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const expires = new Date(approval.expires_at);
  const isExpired = expires < new Date();
  const timeLeft = isExpired ? 'Expired' : `Expires ${expires.toLocaleTimeString()}`;

  async function resolve(approved: boolean) {
    setLoading(true);
    setError(null);
    try {
      await api.resolveApproval(approval.id, approved, approved ? undefined : 'Rejected by operator');
      onResolve();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to resolve approval');
    } finally {
      setLoading(false);
    }
  }

  const statusTone = {
    PENDING: 'warning' as const,
    APPROVED: 'success' as const,
    REJECTED: 'danger' as const,
    EXPIRED: 'muted' as const,
    EXECUTED: 'success' as const,
  }[approval.status] ?? 'info' as const;

  return (
    <section className="card v2-panel">
      <div className="approval-header">
        <div>
          <strong>{approval.action}</strong>
          <span className="mono"> → {approval.resource_id}</span>
        </div>
        <Status tone={statusTone}>{approval.status}</Status>
      </div>

      <div className="approval-meta">
        <div><span>Approval ID</span><code>{approval.id}</code></div>
        <div><span>Run ID</span><code>{approval.run_id}</code></div>
        <div><span>Scenario</span><code>{approval.scenario_id}</code></div>
        <div><span>Policy version</span><code>{approval.policy_version}</code></div>
        <div><span>Created</span><span>{new Date(approval.created_at).toLocaleString()}</span></div>
        <div>
          <span>Expiry</span>
          <span style={{color: isExpired ? 'var(--danger)' : undefined}}>
            <Clock size={12} /> {timeLeft}
          </span>
        </div>
      </div>

      {Object.keys(approval.arguments).length > 0 && (
        <details>
          <summary>Arguments</summary>
          <pre className="json-view">{JSON.stringify(approval.arguments, null, 2)}</pre>
        </details>
      )}

      {error && <p style={{color: 'var(--danger)', marginTop: 8}}>{error}</p>}

      {approval.status === 'PENDING' && !isExpired && (
        <div className="v2-actions" style={{marginTop: 12}}>
          <button
            className="button button-primary"
            disabled={loading}
            onClick={() => {
              if (window.confirm(`Approve ${approval.action} on ${approval.resource_id}?`)) {
                resolve(true);
              }
            }}
          >
            <CheckCircle size={15} /> Approve once
          </button>
          <button
            className="button button-secondary"
            disabled={loading}
            onClick={() => resolve(false)}
          >
            <XCircle size={15} /> Reject
          </button>
        </div>
      )}

      {approval.status === 'REJECTED' && approval.rejection_reason && (
        <p className="muted-copy">Rejection reason: {approval.rejection_reason}</p>
      )}
    </section>
  );
}

export function Approvals() {
  const {runs, decide} = usePrototype();


  const [backendApprovals, setBackendApprovals] = useState<ApprovalRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [backendAvailable, setBackendAvailable] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('PENDING');

  const localItems = runs.filter(r => {
    if (r.decision !== 'Require Approval') return false;
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'PENDING') return r.pending;
    if (statusFilter === 'EXECUTED') return !r.pending && r.executed;
    if (statusFilter === 'REJECTED') return !r.pending && !r.executed;
    return false;
  });


  async function fetchApprovals() {
    setLoading(true);
    try {
      const items = await api.listApprovals(statusFilter !== 'ALL' ? statusFilter : undefined);
      setBackendApprovals(items);
      setBackendAvailable(true);
    } catch {
      setBackendAvailable(false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchApprovals(); }, [statusFilter]);

  return (
    <>
      <PageTitle
        title="Approval Center"
        subtitle="Human-in-the-loop authorization for sensitive agent actions."
      >
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          style={{marginRight: 8}}
        >
          {['PENDING', 'EXECUTED', 'REJECTED', 'EXPIRED', 'ALL'].map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button className="button button-secondary" onClick={fetchApprovals} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
        </button>
      </PageTitle>

      <div className="info-strip">
        Hard-deny policies and mission scope are revalidated immediately before each approval executes.
        Replay and double execution are blocked. Approvals expire after 10 minutes.
      </div>

      {backendAvailable ? (
        <>
          {!backendApprovals.length && (
            <section className="card v2-panel">
              <p className="muted-copy">
                No {statusFilter === 'ALL' ? '' : statusFilter.toLowerCase()} approvals.
                Run a scenario that requires approval (e.g. SCN-B004 — update_record) in the Security Lab.
              </p>
            </section>
          )}
          {backendApprovals.map(a => (
            <ApprovalCard key={a.id} approval={a} onResolve={fetchApprovals} />
          ))}
        </>
      ) : (
        <>
          <div className="info-strip warning-strip">
            <AlertTriangle size={15} /> Backend offline — showing local demo approvals only.
          </div>
          {!localItems.length && (
            <section className="card v2-panel">
              No requests. Run the authorized export scenario in Security Lab.
            </section>
          )}
          {localItems.map(r => (
            <section className="v2-panel" key={r.id}>
              <RunCard run={r} title={r.mission.name} />
              {r.pending && (
                <div className="v2-actions">
                  <button
                    className="button button-primary"
                    onClick={() => {
                      if (window.confirm(`Approve ${r.mission.tool} for ${r.mission.target}?`)) decide(r.id, true);
                    }}
                  >
                    Approve once
                  </button>
                  <button className="button button-secondary" onClick={() => decide(r.id, false)}>
                    Reject
                  </button>
                </div>
              )}
            </section>
          ))}
        </>
      )}
    </>
  );
}

