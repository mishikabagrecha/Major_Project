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
  FileText
} from 'lucide-react';
import {
  Card,
  Button,
  LoadingScreen,
  SeverityBadge,
  StatusBadge,
  CategoryBadge,
  Alert
} from '@/components/ui';
import { incidentApi } from '@/services/apiClient';
import { formatDateTime, timeAgo, categoryLabel } from '@/lib/utils';
import type { Incident, IncidentAnalysis } from '@/types';

export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [analysis, setAnalysis] = useState<IncidentAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [error, setError] = useState('');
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
  }, [id]);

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

          <div style={{ display: 'flex', gap: '0.5rem' }}>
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
    </div>
  );
}
