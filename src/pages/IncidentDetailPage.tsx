import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bot,
  Clock,
  ExternalLink,
  AlertTriangle,
  CheckCircle,
  Shield,
  ChevronRight,
  FileText,
  Printer,
  UserCheck,
  Flag
} from 'lucide-react';
import {
  Card,
  Button,
  LoadingScreen,
  SeverityBadge,
  StatusBadge,
  CategoryBadge,
  Alert,
  Modal,
  FormField
} from '@/components/ui';
import { incidentApi } from '@/services/apiClient';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { formatDateTime, timeAgo, categoryLabel } from '@/lib/utils';
import type { Incident, IncidentAnalysis } from '@/types';

export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { addToast } = useToastStore();
  const isAnalystOrAdmin = user?.role === 'analyst' || user?.role === 'admin';
  const [incident, setIncident] = useState<Incident | null>(null);
  const [analysis, setAnalysis] = useState<IncidentAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysts, setAnalysts] = useState<Array<{ id: string; full_name: string; email: string; role: string }>>([]);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [showFpModal, setShowFpModal] = useState(false);
  const [resCategory, setResCategory] = useState('Containment & Remediation');
  const [resSummary, setResSummary] = useState('');
  const [resActions, setResActions] = useState('');
  const [fpExplanation, setFpExplanation] = useState('');
  const [submittingWorkflow, setSubmittingWorkflow] = useState(false);
  const justSubmitted = searchParams.get('submitted') === 'true';

  useEffect(() => {
    if (!id) return;
    incidentApi.get(id).then((res) => {
      if (res.ok && res.data) {
        setIncident(res.data);
        incidentApi.getAnalysis(id).then((aRes) => {
          if (aRes.ok && aRes.data) setAnalysis(aRes.data);
          setLoading(false);
        });
      } else {
        setError(res.error?.message ?? 'Incident record not found');
        setLoading(false);
      }
    });
    if (isAnalystOrAdmin) {
      incidentApi.getAnalysts().then((res) => {
        if (res.ok && res.data) setAnalysts(res.data);
      });
    }
  }, [id, isAnalystOrAdmin]);

  async function runAnalysis() {
    if (!id) return;
    setAnalysisLoading(true);
    const res = await incidentApi.runAnalysis(id);
    if (res.ok && res.data) {
      setAnalysis(res.data);
      const iRes = await incidentApi.get(id);
      if (iRes.ok && iRes.data) setIncident(iRes.data);
    }
    setAnalysisLoading(false);
  }

  if (loading) return <LoadingScreen text="Loading incident details…" />;
  if (error || !incident) {
    return (
      <div style={{ maxWidth: '600px', margin: '2rem auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <Button variant="ghost" size="sm" onClick={() => navigate('/incidents')} style={{ width: 'fit-content' }}>
          <ArrowLeft size={14} /> Back to Incidents
        </Button>
        <Alert variant="danger" icon={<AlertTriangle size={15} />}>
          {error || 'Incident was not found in database.'}
        </Alert>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.375rem' }}>
          <button
            className="btn btn-ghost btn-sm"
            style={{ padding: '0.2rem 0.4rem', fontSize: '0.75rem' }}
            onClick={() => navigate('/incidents')}
          >
            <ArrowLeft size={13} /> Back to Repository
          </button>
          <span style={{ color: 'var(--border-strong)' }}>/</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--color-accent)' }}>
            {incident.reportNumber}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              {incident.title}
            </h1>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem', alignItems: 'center' }}>
              <CategoryBadge category={incident.category} />
              <SeverityBadge severity={incident.severity} />
              <StatusBadge status={incident.status} />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Reported {timeAgo(incident.reportedAt)} ({formatDateTime(incident.reportedAt)})
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {isAnalystOrAdmin && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <UserCheck size={13} style={{ color: 'var(--text-muted)' }} />
                <select
                  className="form-select"
                  style={{ fontSize: '0.75rem', padding: '0.3rem 0.5rem', minWidth: '150px' }}
                  value={incident.assignedToId || ''}
                  onChange={async (e) => {
                    if (!id) return;
                    setActionError('');
                    setActionMessage('');
                    const val = e.target.value || null;
                    const res = await incidentApi.assign(id, val);
                    if (res.ok && res.data) {
                      setIncident((prev) => prev ? { ...prev, ...res.data! } : res.data!);
                      setActionMessage(val ? `Assigned to ${res.data.assignedToName || 'analyst'}` : 'Incident unassigned');
                    } else {
                      setActionError(res.error?.message || 'Failed to assign analyst');
                    }
                  }}
                >
                  <option value="">Unassigned</option>
                  {analysts.map((a) => (
                    <option key={a.id} value={a.id}>{a.full_name} ({a.role})</option>
                  ))}
                </select>
              </div>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => window.print()}
              id="export-pdf-btn"
            >
              <Printer size={13} /> Export PDF
            </Button>
            {isAnalystOrAdmin && incident.status !== 'resolved' && incident.status !== 'false_positive' && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setShowResolveModal(true)}
                  id="resolve-incident-btn"
                >
                  <CheckCircle size={13} /> Resolve
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowFpModal(true)}
                  id="false-positive-btn"
                >
                  <Flag size={13} /> False Positive
                </Button>
              </>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/copilot/${id}`)}
              id="open-copilot-btn"
            >
              <Bot size={13} /> Open in Security Assistant
            </Button>
          </div>
        </div>
      </div>

      {justSubmitted && (
        <Alert variant="success" icon={<CheckCircle size={15} />}>
          Your report has been submitted successfully (Report #{incident.reportNumber}). Our automated security assistant has analyzed this case and provided immediate guidance below.
        </Alert>
      )}
      {actionMessage && (
        <Alert variant="success" icon={<CheckCircle size={15} />}>
          {actionMessage}
        </Alert>
      )}
      {actionError && (
        <Alert variant="danger" icon={<AlertTriangle size={15} />}>
          {actionError}
        </Alert>
      )}
      {incident.status === 'resolved' && incident.resolutionSummary && (
        <Alert variant="success" icon={<CheckCircle size={15} />}>
          <strong>Resolved ({incident.resolutionCategory}):</strong> {incident.resolutionSummary}
          {incident.actionsTaken && <div style={{ marginTop: '0.25rem', fontSize: '0.8125rem' }}><strong>Actions Taken:</strong> {incident.actionsTaken}</div>}
        </Alert>
      )}
      {incident.status === 'false_positive' && incident.falsePositiveReason && (
        <Alert variant="info" icon={<Flag size={15} />}>
          <strong>Marked as False Positive:</strong> {incident.falsePositiveReason}
        </Alert>
      )}

      {/* Main Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: '1.25rem', alignItems: 'start' }}>
        {/* Left Column: Description & Evidence */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <div style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              Case Narrative
            </div>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-primary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
              {incident.description}
            </div>

            {/* Suspicious link / sender indicator */}
            {(incident.suspiciousUrl || incident.suspiciousSender) && (
              <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Observed Targets & Links
                </span>

                {incident.suspiciousUrl && (
                  <div style={{ padding: '0.625rem 0.75rem', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', fontSize: '0.8125rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.125rem' }}>
                      <span style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--color-critical-text)' }}>SUBMITTED URL</span>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>Not visited</span>
                    </div>
                    <code style={{ fontFamily: 'var(--font-mono)' }}>{incident.suspiciousUrl}</code>
                  </div>
                )}

                {incident.suspiciousSender && (
                  <div style={{ padding: '0.625rem 0.75rem', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', fontSize: '0.8125rem' }}>
                    <span style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--color-medium-text)', display: 'block', marginBottom: '0.125rem' }}>REPORTED SENDER</span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>{incident.suspiciousSender}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Evidence Attachments */}
          <div className="card">
            <div style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              Evidence Artifacts ({incident.evidence?.length ?? 0})
            </div>

            {(!incident.evidence || incident.evidence.length === 0) ? (
              <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                No external evidence artifacts attached to this case.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {incident.evidence.map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.625rem',
                      padding: '0.5rem 0.75rem',
                      background: 'var(--bg-hover)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '0.8125rem'
                    }}
                  >
                    <FileText size={15} style={{ color: 'var(--color-accent)', flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ev.name}</div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                        {ev.type} · {(ev.size / 1024).toFixed(0)} KB · Metadata logged
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: AI Triage & Analyst State */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.875rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <Bot size={15} style={{ color: 'var(--color-accent)' }} />
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>AI Copilot Triage</span>
              </div>
              <span className="badge badge-info">NLP v1.0</span>
            </div>

            {analysis ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <SeverityBadge severity={analysis.predictedSeverity} />
                  <CategoryBadge category={analysis.predictedCategory} />
                  {analysis.confidenceScore && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', fontFamily: 'var(--font-mono)' }}>
                      Confidence: {Math.round(analysis.confidenceScore * 100)}%
                    </span>
                  )}
                </div>

                <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {analysis.plainLanguageExplanation}
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate(`/copilot/${id}`)}
                  id="view-full-analysis-btn"
                  style={{ width: '100%', marginTop: '0.25rem' }}
                >
                  Open Full Remediation Checklist <ChevronRight size={13} />
                </Button>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                  Triage assessment has not yet been computed for this report.
                </div>
                <Button
                  size="sm"
                  onClick={runAnalysis}
                  loading={analysisLoading}
                  disabled={analysisLoading}
                  id="run-analysis-btn"
                >
                  <Bot size={13} /> Run Copilot Analysis
                </Button>
              </div>
            )}
          </div>

          {/* Analyst Section */}
          {(incident.analystNotes || incident.resolutionNotes) && (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.75rem' }}>
                <Shield size={14} style={{ color: 'var(--color-accent)' }} />
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>SOC Analyst Notes</span>
              </div>
              {incident.analystNotes && (
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', lineHeight: 1.6, marginBottom: '0.5rem' }}>
                  {incident.analystNotes}
                </div>
              )}
              {incident.resolutionNotes && (
                <Alert variant="success" icon={<CheckCircle size={14} />}>
                  <strong>Resolution:</strong> {incident.resolutionNotes}
                </Alert>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Resolve Incident Modal */}
      <Modal
        open={showResolveModal}
        onClose={() => setShowResolveModal(false)}
        title={`Resolve Incident ${incident.reportNumber}`}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setShowResolveModal(false)} disabled={submittingWorkflow}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={submittingWorkflow}
              disabled={submittingWorkflow || resSummary.trim().length < 10 || resActions.trim().length < 5}
              onClick={async () => {
                if (!id) return;
                setSubmittingWorkflow(true);
                setActionError('');
                const res = await incidentApi.resolve(id, {
                  resolution_category: resCategory,
                  resolution_summary: resSummary.trim(),
                  actions_taken: resActions.trim(),
                });
                setSubmittingWorkflow(false);
                if (res.ok && res.data) {
                  setIncident((prev) => prev ? { ...prev, ...res.data!, resolutionCategory: resCategory, resolutionSummary: resSummary.trim(), actionsTaken: resActions.trim() } : res.data!);
                  setShowResolveModal(false);
                  setActionMessage('Incident resolved and persisted to database.');
                  addToast({ title: 'Incident Resolved', description: `${incident.reportNumber} marked as resolved.`, variant: 'success' });
                } else {
                  setActionError(res.error?.message || 'Failed to resolve incident');
                }
              }}
            >
              Confirm Resolution
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <FormField label="Resolution Category" required>
            <select className="form-select" value={resCategory} onChange={(e) => setResCategory(e.target.value)}>
              <option value="Containment & Remediation">Containment &amp; Remediation</option>
              <option value="Account Secured">Account Secured</option>
              <option value="Threat Blocked">Threat Blocked</option>
              <option value="Patch Applied">Patch Applied</option>
              <option value="User Educated">User Educated</option>
              <option value="Other">Other</option>
            </select>
          </FormField>
          <FormField label="Investigation Summary" required helper="Minimum 10 characters">
            <textarea
              className="form-textarea"
              rows={3}
              placeholder="Summarize root cause and investigation findings..."
              value={resSummary}
              onChange={(e) => setResSummary(e.target.value)}
            />
          </FormField>
          <FormField label="Actions Taken" required helper="Minimum 5 characters">
            <textarea
              className="form-textarea"
              rows={3}
              placeholder="List containment, eradication, and recovery actions..."
              value={resActions}
              onChange={(e) => setResActions(e.target.value)}
            />
          </FormField>
        </div>
      </Modal>

      {/* False Positive Modal */}
      <Modal
        open={showFpModal}
        onClose={() => setShowFpModal(false)}
        title={`Report False Positive — ${incident.reportNumber}`}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setShowFpModal(false)} disabled={submittingWorkflow}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={submittingWorkflow}
              disabled={submittingWorkflow || fpExplanation.trim().length < 10}
              onClick={async () => {
                if (!id) return;
                setSubmittingWorkflow(true);
                setActionError('');
                const res = await incidentApi.reportFalsePositive(id, fpExplanation.trim());
                setSubmittingWorkflow(false);
                if (res.ok && res.data) {
                  setIncident((prev) => prev ? { ...prev, ...res.data!, falsePositiveReason: fpExplanation.trim() } : res.data!);
                  setShowFpModal(false);
                  setActionMessage('Incident marked as False Positive.');
                  addToast({ title: 'Marked as False Positive', description: `${incident.reportNumber} updated.`, variant: 'info' });
                } else {
                  setActionError(res.error?.message || 'Failed to mark false positive');
                }
              }}
            >
              Confirm False Positive
            </Button>
          </>
        }
      >
        <FormField label="Mandatory Explanation" required helper="Minimum 10 characters">
          <textarea
            className="form-textarea"
            rows={4}
            placeholder="Explain why this alert/incident is a false positive..."
            value={fpExplanation}
            onChange={(e) => setFpExplanation(e.target.value)}
          />
        </FormField>
      </Modal>
    </div>
  );
}
