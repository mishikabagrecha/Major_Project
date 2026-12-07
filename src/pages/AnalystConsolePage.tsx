import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Search,
  Bot,
  RefreshCw,
  Shield,
  Save,
  CheckCircle,
  ExternalLink,
  Clock,
  Send,
  AlertTriangle,
  UserCheck
} from 'lucide-react';
import {
  Card,
  Button,
  LoadingScreen,
  CategoryBadge,
  SeverityBadge,
  StatusBadge,
  EmptyState,
  Alert
} from '@/components/ui';
import { incidentApi, dashboardApi } from '@/services/apiClient';
import { useAuthStore } from '@/store/authStore';
import { timeAgo, formatDateTime } from '@/lib/utils';
import type { Incident, IncidentStatus, IncidentSeverity, IncidentCategory, DashboardSummary } from '@/types';

export default function AnalystConsolePage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [assignedToMe, setAssignedToMe] = useState(false);
  const [sortBy, setSortBy] = useState<'reportedAt' | 'severity' | 'status' | 'title'>('reportedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [analysts, setAnalysts] = useState<Array<{ id: string; full_name: string; email: string; role: string }>>([]);

  // Triage actions
  const [noteText, setNoteText] = useState('');
  const [newStatus, setNewStatus] = useState<IncidentStatus | ''>('');
  const [savingAction, setSavingAction] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    const res = await incidentApi.list({
      search,
      status: statusFilter as IncidentStatus | '',
      severity: severityFilter as IncidentSeverity | '',
      category: categoryFilter as IncidentCategory | '',
      assignedToMe,
      page: 1,
      pageSize: 30,
      sortBy,
      sortOrder,
    }, undefined, 'analyst');

    if (res.ok && res.data) {
      setIncidents(res.data.data);
      if (res.data.data.length > 0) {
        setSelectedIncident((prev) => {
          if (!prev) return res.data!.data[0];
          const found = res.data!.data.find((i) => i.id === prev.id);
          return found || res.data!.data[0];
        });
      } else {
        setSelectedIncident(null);
      }
    }
    setLoading(false);
  }, [search, statusFilter, severityFilter, categoryFilter, assignedToMe, sortBy, sortOrder]);

  useEffect(() => {
    dashboardApi.getSummary(user?.id, user?.role).then((res) => {
      if (res.ok && res.data) setSummary(res.data);
    });
    incidentApi.getAnalysts().then((res) => {
      if (res.ok && res.data) setAnalysts(res.data);
    });
  }, [user?.id, user?.role]);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  useEffect(() => {
    if (selectedIncident) {
      setNewStatus(selectedIncident.status);
      setNoteText(selectedIncident.analystNotes ?? '');
      setActionSuccess('');
      setActionError('');
    }
  }, [selectedIncident]);

  async function handleApplyTriage() {
    if (!selectedIncident) return;
    setSavingAction(true);
    setActionSuccess('');
    setActionError('');

    try {
      const promises: Promise<unknown>[] = [];
      if (newStatus && newStatus !== selectedIncident.status) {
        promises.push(incidentApi.updateStatus(selectedIncident.id, newStatus as IncidentStatus, noteText || undefined));
      }
      if (noteText && noteText !== selectedIncident.analystNotes) {
        promises.push(incidentApi.addAnalystNote(selectedIncident.id, noteText, user!.id));
      }

      await Promise.all(promises);
      setActionSuccess('Incident status and notes updated.');
      const updatedRes = await incidentApi.get(selectedIncident.id);
      if (updatedRes.ok && updatedRes.data) {
        setSelectedIncident(updatedRes.data);
      }
      fetchIncidents();
    } catch (err) {
      setActionError('Failed to record triage updates.');
    } finally {
      setSavingAction(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minHeight: 'calc(100vh - 8rem)' }}>
      {/* Console Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.375rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            SOC Analyst Investigation Console
          </h1>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Real-time queue triage, indicator review, and case lifecycle management
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button className="btn btn-secondary btn-sm" onClick={fetchIncidents} title="Refresh Queue">
            <RefreshCw size={13} /> Refresh Queue
          </button>
        </div>
      </div>

      {/* Real-Time Analyst KPI Metrics */}
      {summary && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1rem',
        }}>
          <div className="card" style={{ padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Assigned to Me</div>
              <div style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--text-primary)' }}>{summary.assignedToMe ?? 0}</div>
            </div>
            <UserCheck size={18} style={{ color: 'var(--color-accent)' }} />
          </div>
          <div className="card" style={{ padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Critical Incidents</div>
              <div style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--color-danger)' }}>{summary.highPriorityReports ?? 0}</div>
            </div>
            <AlertTriangle size={18} style={{ color: 'var(--color-danger)' }} />
          </div>
          <div className="card" style={{ padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Pending Investigations</div>
              <div style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--color-warning)' }}>{summary.pendingInvestigations ?? summary.openIncidents ?? 0}</div>
            </div>
            <Clock size={18} style={{ color: 'var(--color-warning)' }} />
          </div>
          <div className="card" style={{ padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Resolved Incidents</div>
              <div style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--color-success)' }}>{summary.resolvedReports ?? 0}</div>
            </div>
            <CheckCircle size={18} style={{ color: 'var(--color-success)' }} />
          </div>
        </div>
      )}

      {/* Split-Pane Investigation Workspace */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(300px, 380px) minmax(0, 1fr)',
        gap: '1rem',
        flex: 1,
        alignItems: 'stretch'
      }}>
        {/* Left Pane: Incident Queue List */}
        <div className="card" style={{ padding: 0, display: 'flex', flexDirection: 'column', height: '100%', maxHeight: 'calc(100vh - 12rem)' }}>
          {/* Filters */}
          <div style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-default)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ position: 'relative' }}>
              <Search size={13} style={{ position: 'absolute', left: '0.625rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="search"
                className="form-input"
                style={{ paddingLeft: '2rem', paddingRight: '0.5rem', fontSize: '0.75rem' }}
                placeholder="Filter cases by title, report ID…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.375rem' }}>
              <select
                className="form-select"
                style={{ fontSize: '0.75rem', padding: '0.3rem 0.5rem' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="new">New</option>
                <option value="under_review">Under Review</option>
                <option value="analyzed">Analyzed</option>
                <option value="resolved">Resolved</option>
                <option value="false_positive">False Positive</option>
                <option value="closed">Closed</option>
              </select>

              <select
                className="form-select"
                style={{ fontSize: '0.75rem', padding: '0.3rem 0.5rem' }}
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
              >
                <option value="">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: '0.375rem' }}>
              <select
                className="form-select"
                style={{ fontSize: '0.75rem', padding: '0.3rem 0.5rem' }}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">All Categories</option>
                <option value="phishing">Phishing</option>
                <option value="malware">Malware</option>
                <option value="ransomware">Ransomware</option>
                <option value="unauthorized_access">Unauthorized Access</option>
                <option value="data_breach">Data Breach</option>
                <option value="financial_fraud">Financial Fraud</option>
                <option value="other">Other</option>
              </select>

              <select
                className="form-select"
                style={{ fontSize: '0.75rem', padding: '0.3rem 0.5rem' }}
                value={`${sortBy}:${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split(':');
                  setSortBy(field as any);
                  setSortOrder(order as 'asc' | 'desc');
                }}
              >
                <option value="reportedAt:desc">Newest First</option>
                <option value="reportedAt:asc">Oldest First</option>
                <option value="severity:desc">Severity (High-Low)</option>
                <option value="status:asc">Status (A-Z)</option>
                <option value="title:asc">Title (A-Z)</option>
              </select>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.75rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={assignedToMe}
                onChange={(e) => setAssignedToMe(e.target.checked)}
              />
              Assigned to Me Only
            </label>
          </div>

          {/* Queue Items */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '0.375rem' }}>
            {loading ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center' }}>
                <span className="spinner" style={{ width: 18, height: 18 }} />
              </div>
            ) : incidents.length === 0 ? (
              <EmptyState title="Queue is empty" description="No incidents match the active filters." />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {incidents.map((inc) => {
                  const isSelected = selectedIncident?.id === inc.id;
                  return (
                    <div
                      key={inc.id}
                      onClick={() => setSelectedIncident(inc)}
                      style={{
                        padding: '0.625rem 0.75rem',
                        borderRadius: 'var(--radius-sm)',
                        background: isSelected ? 'var(--bg-hover)' : 'transparent',
                        border: `1px solid ${isSelected ? 'var(--color-accent-border)' : 'transparent'}`,
                        cursor: 'pointer',
                        transition: 'background var(--transition-fast)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6875rem', color: isSelected ? 'var(--color-accent)' : 'var(--text-muted)' }}>
                          {inc.reportNumber}
                        </span>
                        <SeverityBadge severity={inc.severity} />
                      </div>
                      <div style={{
                        fontSize: '0.8125rem',
                        fontWeight: isSelected ? 600 : 500,
                        color: 'var(--text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        marginBottom: '0.25rem'
                      }}>
                        {inc.title}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <StatusBadge status={inc.status} />
                        <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>{timeAgo(inc.reportedAt)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Pane: Selected Case Details & Triage Actions */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', height: '100%', overflowY: 'auto' }}>
          {!selectedIncident ? (
            <EmptyState
              icon={<FileText size={24} />}
              title="Select an incident"
              description="Choose a case from the queue on the left to inspect indicators and update case status."
            />
          ) : (
            <>
              {/* Selected Case Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem', color: 'var(--color-accent)', fontWeight: 600 }}>
                      {selectedIncident.reportNumber}
                    </span>
                    <CategoryBadge category={selectedIncident.category} />
                    <SeverityBadge severity={selectedIncident.severity} />
                  </div>
                  <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {selectedIncident.title}
                  </h2>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                    Reporter: {selectedIncident.reportedBy} · {formatDateTime(selectedIncident.reportedAt)}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(`/copilot/${selectedIncident.id}`)}
                    id="open-copilot-btn"
                  >
                    <Bot size={13} /> Open Copilot Triage
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(`/incidents/${selectedIncident.id}`)}
                  >
                    Full Case View
                  </Button>
                </div>
              </div>

              {actionSuccess && (
                <Alert variant="success" icon={<CheckCircle size={14} />}>{actionSuccess}</Alert>
              )}
              {actionError && (
                <Alert variant="danger" icon={<AlertTriangle size={14} />}>{actionError}</Alert>
              )}

              {/* Case Narrative */}
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '0.375rem' }}>
                  Incident Description
                </span>
                <div style={{
                  padding: '0.875rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-hover)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.8125rem',
                  lineHeight: 1.6,
                  color: 'var(--text-primary)',
                  whiteSpace: 'pre-wrap'
                }}>
                  {selectedIncident.description}
                </div>
              </div>

              {/* Suspicious URL / Sender */}
              {(selectedIncident.suspiciousUrl || selectedIncident.suspiciousSender) && (
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '0.375rem' }}>
                    Reported Indicators
                  </span>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', padding: '0.5rem 0.75rem', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                    {selectedIncident.suspiciousUrl && <div>URL: {selectedIncident.suspiciousUrl}</div>}
                    {selectedIncident.suspiciousSender && <div>Sender: {selectedIncident.suspiciousSender}</div>}
                  </div>
                </div>
              )}

              {/* Analyst Triage Controls */}
              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  SOC Analyst Case Actions
                </span>

                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(180px, 240px) 1fr', gap: '0.875rem', alignItems: 'start' }}>
                  <div>
                    <label className="form-label" style={{ marginBottom: '0.25rem' }}>Update Case Status</label>
                    <select
                      className="form-select"
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as IncidentStatus)}
                      style={{ fontSize: '0.8125rem' }}
                      id="analyst-status-select"
                    >
                      <option value="new">New (Unassigned)</option>
                      <option value="under_review">Under Review</option>
                      <option value="analyzed">Analyzed (Copilot Triage)</option>
                      <option value="analyst_reviewed">Analyst Confirmed</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label" style={{ marginBottom: '0.25rem' }}>Analyst Investigation Notes</label>
                    <textarea
                      className="form-textarea"
                      placeholder="Add forensic notes, threat attribution, or containment observations…"
                      rows={3}
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      style={{ fontSize: '0.8125rem' }}
                      id="analyst-notes-input"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                  <Button
                    size="sm"
                    onClick={handleApplyTriage}
                    loading={savingAction}
                    disabled={savingAction}
                    id="save-triage-btn"
                  >
                    <Save size={14} /> Save Triage Changes
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
