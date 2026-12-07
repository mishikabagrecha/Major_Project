import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  AlertTriangle,
  CheckCircle,
  RotateCcw,
  ArrowUpRight,
  ExternalLink,
  FileWarning,
} from 'lucide-react';
import {
  Button,
  LoadingScreen,
  Alert,
  EmptyState,
  SeverityBadge,
  StatusBadge,
  CategoryBadge,
  Modal,
  FormField,
} from '@/components/ui';
import { incidentApi, adminApi } from '@/services/apiClient';
import { useToastStore } from '@/store/toastStore';
import { timeAgo } from '@/lib/utils';
import type { Incident, IncidentStatus, IncidentSeverity, IncidentCategory } from '@/types';

export default function AdminIncidentsPage() {
  const { addToast } = useToastStore();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [analysts, setAnalysts] = useState<Array<{ id: string; full_name: string; role: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Reopen modal
  const [reopenTarget, setReopenTarget] = useState<Incident | null>(null);
  const [reopenReason, setReopenReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [iRes, aRes] = await Promise.all([
      incidentApi.list({
        search,
        status: statusFilter as IncidentStatus | '',
        severity: severityFilter as IncidentSeverity | '',
        category: categoryFilter as IncidentCategory | '',
        page: 1,
        pageSize: 50,
        sortBy: 'reportedAt',
        sortOrder: 'desc',
      }, undefined, 'admin'),
      incidentApi.getAnalysts(),
    ]);
    if (iRes.ok && iRes.data) {
      setIncidents(iRes.data.data || []);
    } else {
      setError(iRes.error?.message || 'Failed to load incidents');
    }
    if (aRes.ok && aRes.data) {
      setAnalysts(aRes.data);
    }
    setLoading(false);
  }, [search, statusFilter, severityFilter, categoryFilter]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  async function handleAssign(incidentId: string, analystId: string) {
    setMessage('');
    setError('');
    const res = await incidentApi.assign(incidentId, analystId || null);
    if (res.ok) {
      setMessage('Analyst assignment updated.');
      fetchAll();
    } else {
      setError(res.error?.message || 'Failed to assign analyst');
    }
  }

  async function handleEscalate(inc: Incident) {
    setMessage('');
    setError('');
    const res = await incidentApi.escalate(inc.id, 'Escalated by Administrator for immediate review');
    if (res.ok) {
      setMessage(`Incident ${inc.reportNumber} escalated.`);
      fetchAll();
    } else {
      setError(res.error?.message || 'Failed to escalate incident');
    }
  }

  async function handleReopen(e: React.FormEvent) {
    e.preventDefault();
    if (!reopenTarget) return;
    setSubmitting(true);
    setMessage('');
    setError('');
    const res = await adminApi.reopenIncident(reopenTarget.id, reopenReason.trim());
    setSubmitting(false);
    if (res.ok) {
      setMessage(`Incident ${reopenTarget.reportNumber} reopened.`);
      addToast({ title: 'Incident Reopened', description: `${reopenTarget.reportNumber} returned to review.`, variant: 'info' });
      setReopenTarget(null);
      setReopenReason('');
      fetchAll();
    } else {
      setError(res.error?.message || 'Failed to reopen incident');
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Incident Management</h1>
        <p className="page-subtitle">Platform-wide incident oversight, escalation, analyst assignment, and case reopening.</p>
      </div>

      {message && <Alert variant="success" icon={<CheckCircle size={15} />}>{message}</Alert>}
      {error && <Alert variant="danger" icon={<AlertTriangle size={15} />}>{error}</Alert>}

      <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="search"
            className="form-input"
            style={{ paddingLeft: '2.25rem' }}
            placeholder="Search by report ID, title, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="form-select" style={{ width: 'auto' }} value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select className="form-select" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="submitted">New / Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="analysing">Analyzed</option>
          <option value="resolved">Resolved</option>
          <option value="false_positive">False Positive</option>
          <option value="closed">Closed</option>
        </select>
        <select className="form-select" style={{ width: 'auto' }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All Categories</option>
          <option value="phishing">Phishing</option>
          <option value="malware">Malware</option>
          <option value="ransomware">Ransomware</option>
          <option value="unauthorized_access">Unauthorized Access</option>
          <option value="data_breach">Data Breach</option>
          <option value="financial_fraud">Financial Fraud</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <LoadingScreen text="Loading incidents..." />
        ) : incidents.length === 0 ? (
          <EmptyState icon={<FileWarning size={28} />} title="No incidents found" description="No incidents match your current filters." />
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Incident</th>
                  <th>Category</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Assigned Analyst</th>
                  <th>Reported</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((inc) => {
                  const canReopen = inc.status === 'resolved' || inc.status === 'closed' || inc.status === 'false_positive';
                  return (
                    <tr key={inc.id}>
                      <td>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--color-accent)' }}>{inc.reportNumber}</div>
                        <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{inc.title}</div>
                      </td>
                      <td><CategoryBadge category={inc.category} /></td>
                      <td><SeverityBadge severity={inc.severity} /></td>
                      <td><StatusBadge status={inc.status} /></td>
                      <td>
                        <select
                          className="form-select"
                          style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', minWidth: 160 }}
                          value={inc.assignedToId || ''}
                          onChange={(e) => handleAssign(inc.id, e.target.value)}
                        >
                          <option value="">Unassigned</option>
                          {analysts.map((a) => (
                            <option key={a.id} value={a.id}>{a.full_name} ({a.role})</option>
                          ))}
                        </select>
                      </td>
                      <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{timeAgo(inc.reportedAt)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.375rem' }}>
                          {!canReopen && (
                            <Button variant="secondary" size="sm" onClick={() => handleEscalate(inc)} title="Escalate Incident">
                              <ArrowUpRight size={12} /> Escalate
                            </Button>
                          )}
                          {canReopen && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setReopenTarget(inc);
                                setReopenReason('');
                              }}
                              title="Reopen Incident"
                            >
                              <RotateCcw size={12} /> Reopen
                            </Button>
                          )}
                          <Link to={`/incidents/${inc.id}`} className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>
                            History <ExternalLink size={12} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reopen Modal */}
      <Modal
        open={!!reopenTarget}
        onClose={() => setReopenTarget(null)}
        title={`Reopen Incident ${reopenTarget?.reportNumber || ''}`}
        maxWidth={460}
      >
        <form onSubmit={handleReopen} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          <FormField label="Authorization Reason" required helper="Minimum 5 characters">
            <textarea
              className="form-textarea"
              rows={3}
              required
              minLength={5}
              placeholder="Provide reason for reopening this resolved/closed case..."
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
            />
          </FormField>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button type="button" variant="secondary" size="sm" onClick={() => setReopenTarget(null)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm" loading={submitting}>Confirm Reopen</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
