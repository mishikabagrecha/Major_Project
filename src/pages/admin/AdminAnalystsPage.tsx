import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserCheck, RefreshCw, AlertTriangle, CheckCircle, ExternalLink } from 'lucide-react';
import { Button, LoadingScreen, Alert, EmptyState } from '@/components/ui';
import { adminApi, incidentApi } from '@/services/apiClient';

export default function AdminAnalystsPage() {
  const [analysts, setAnalysts] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadData() {
    setLoading(true);
    setError('');
    const [aRes, iRes] = await Promise.all([
      adminApi.getAnalysts(),
      incidentApi.list({ page: 1, pageSize: 25, sortBy: 'reportedAt', sortOrder: 'desc' }, undefined, 'admin'),
    ]);
    if (aRes.ok && aRes.data) {
      setAnalysts(aRes.data.items || []);
    } else {
      setError(aRes.error?.message || 'Failed to load analyst workloads');
    }
    if (iRes.ok && iRes.data) {
      setIncidents(iRes.data.data || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleReassign(incidentId: string, analystId: string) {
    setMessage('');
    setError('');
    const res = await incidentApi.assign(incidentId, analystId || null);
    if (res.ok) {
      setMessage('Incident assignment updated.');
      loadData();
    } else {
      setError(res.error?.message || 'Failed to reassign incident');
    }
  }

  if (loading) return <LoadingScreen text="Loading analyst workloads..." />;

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">Analyst Management &amp; Workload</h1>
          <p className="page-subtitle">Monitor SOC analyst capacity, investigation performance, and reassign active cases.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={loadData}>
          <RefreshCw size={13} /> Refresh
        </Button>
      </div>

      {message && <Alert variant="success" icon={<CheckCircle size={15} />}>{message}</Alert>}
      {error && <Alert variant="danger" icon={<AlertTriangle size={15} />}>{error}</Alert>}

      {/* Analyst Workload Table */}
      <div className="card" style={{ padding: 0, marginBottom: '1.5rem' }}>
        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-default)', fontWeight: 600, fontSize: '0.9375rem' }}>
          SOC Analysts &amp; Administrators
        </div>
        {analysts.length === 0 ? (
          <EmptyState icon={<UserCheck size={28} />} title="No analysts found" description="Create an analyst account in User Management." />
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Analyst</th>
                  <th>Role</th>
                  <th>Assigned</th>
                  <th>Pending</th>
                  <th>Critical Open</th>
                  <th>Resolved</th>
                  <th>Resolution Rate</th>
                </tr>
              </thead>
              <tbody>
                {analysts.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{a.full_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{a.email}</div>
                    </td>
                    <td><span className="badge badge-info" style={{ textTransform: 'uppercase' }}>{a.role}</span></td>
                    <td style={{ fontWeight: 600 }}>{a.assigned_count}</td>
                    <td style={{ color: 'var(--color-warning)', fontWeight: 600 }}>{a.pending_count}</td>
                    <td style={{ color: 'var(--color-danger)', fontWeight: 600 }}>{a.critical_count}</td>
                    <td style={{ color: 'var(--color-success)', fontWeight: 600 }}>{a.resolved_count}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ width: 64, height: 6, background: 'var(--bg-elevated)', borderRadius: 999, overflow: 'hidden' }}>
                          <div style={{ width: `${a.resolution_rate}%`, height: '100%', background: 'var(--color-success)' }} />
                        </div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{a.resolution_rate}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Reassignment Queue */}
      <div className="card" style={{ padding: 0 }}>
        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-default)', fontWeight: 600, fontSize: '0.9375rem' }}>
          Quick Incident Reassignment
        </div>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Incident</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Assigned Analyst</th>
                <th>View</th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((inc) => (
                <tr key={inc.id}>
                  <td>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--color-accent)' }}>{inc.reportNumber}</div>
                    <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{inc.title}</div>
                  </td>
                  <td><span className={`badge badge-${inc.severity === 'critical' || inc.severity === 'high' ? 'danger' : 'warning'}`}>{inc.severity}</span></td>
                  <td style={{ fontSize: '0.8125rem', textTransform: 'capitalize' }}>{inc.status.replace('_', ' ')}</td>
                  <td>
                    <select
                      className="form-select"
                      style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', minWidth: 180 }}
                      value={inc.assignedToId || ''}
                      onChange={(e) => handleReassign(inc.id, e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {analysts.map((a) => (
                        <option key={a.id} value={a.id}>{a.full_name} ({a.role})</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <Link to={`/incidents/${inc.id}`} style={{ color: 'var(--color-accent)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem' }}>
                      Inspect <ExternalLink size={12} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
