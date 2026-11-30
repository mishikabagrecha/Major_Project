import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bot,
  ArrowLeft,
  AlertTriangle,
  CheckCircle,
  Shield,
  ChevronDown,
  ChevronUp,
  Info,
  RefreshCw,
  AlertCircle,
  Sparkles,
  Play,
  FileSearch,
} from 'lucide-react';
import {
  Button,
  LoadingScreen,
  Alert,
  SeverityBadge,
  CategoryBadge,
  EmptyState,
} from '@/components/ui';
import { incidentApi } from '@/services/apiClient';
import { useAuthStore } from '@/store/authStore';
import { formatDateTime } from '@/lib/utils';
import type { Incident, IncidentAnalysis, RecommendedAction } from '@/types';

function ConfidenceBar({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const color = pct >= 70 ? 'var(--color-success)' : pct >= 45 ? 'var(--color-accent)' : 'var(--color-critical)';

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem', fontSize: '0.75rem' }}>
        <span style={{ color: 'var(--text-muted)' }}>Empirical Posterior Confidence</span>
        <span style={{ color, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{pct}%</span>
      </div>
      <div className="confidence-bar">
        <div className="confidence-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
        Derived from TF-IDF n-gram text classification model across 5 incident categories.
      </div>
    </div>
  );
}

function ActionItem({ action, index }: { action: RecommendedAction; index: number }) {
  const [done, setDone] = useState(action.completed ?? false);
  const urgencyLabel =
    action.urgency === 'immediate' ? 'Immediate' :
    action.urgency === 'soon' ? 'Priority' :
    'Follow-up';

  const badgeVariant =
    action.urgency === 'immediate' ? 'critical' :
    action.urgency === 'soon' ? 'medium' :
    'neutral';

  return (
    <div className={`checklist-item${done ? ' completed' : ''}`}>
      <button
        type="button"
        className={`checklist-checkbox${done ? ' checked' : ''}`}
        onClick={() => setDone(!done)}
        aria-label={done ? 'Mark as incomplete' : 'Mark as complete'}
        id={`action-check-${index}`}
      >
        {done && <span style={{ color: '#FFFFFF', fontSize: 10 }}>✓</span>}
      </button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem', flexWrap: 'wrap' }}>
          <span style={{
            fontSize: '0.8125rem',
            fontWeight: 600,
            color: done ? 'var(--text-muted)' : 'var(--text-primary)',
            textDecoration: done ? 'line-through' : 'none'
          }}>
            {action.action}
          </span>
          <span className={`badge badge-${badgeVariant}`} style={{ fontSize: '0.625rem', padding: '0.1rem 0.35rem' }}>
            {urgencyLabel}
          </span>
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
          {action.detail}
        </div>
      </div>
    </div>
  );
}

const PRESET_SCENARIOS = [
  {
    label: 'Phishing Email Simulation',
    category: 'phishing',
    title: 'Urgent MFA Reset Phishing Attempt',
    description: 'Received an email from noreply@mcrosoft-sec-portal.xyz urging me to immediately confirm my university MFA credentials or my account will be locked within 1 hour. Embedded link: http://auth-verify-portal.top/login.php',
    systems: 'University Outlook 365, CS Faculty Workstation',
  },
  {
    label: 'Ransomware Detection',
    category: 'malware',
    title: 'Locked Desktop & Crypto Ransom Note',
    description: 'Workstation screen is frozen showing README_RESTORE_FILES.txt. All documents in Documents and Desktop now have the extension .crypt_2026. The note instructs to pay 1.5 BTC to a wallet address to recover decryption keys.',
    systems: 'Finance Lab PC-12',
  },
  {
    label: 'Vendor Wire Redirection',
    category: 'financial_fraud',
    title: 'Supplier Banking Alteration Request',
    description: 'Received an urgent email claiming to be from our hardware vendor Acme Tech requesting all outstanding invoice payments be diverted to an alternate wire routing account ending in 8831 due to a bank audit.',
    systems: 'Accounts Payable Billing System',
  },
  {
    label: 'Credential Compromise',
    category: 'unauthorized_access',
    title: 'Multiple Failed SSH Root Logins',
    description: 'Auth logs indicate over 4,000 brute-force SSH connection attempts from unknown foreign IP 194.26.29.112 targeting root and student accounts, followed by a successful login via compromised private key.',
    systems: 'Main Compute Cluster head-node',
  },
];

export default function CopilotPage() {
  const { incidentId: routeIncidentId } = useParams<{ incidentId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, token } = useAuthStore();

  const [activeTab, setActiveTab] = useState<'case' | 'sandbox'>('case');
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedId, setSelectedId] = useState<string>(routeIncidentId || searchParams.get('id') || '');
  const [incident, setIncident] = useState<Incident | null>(null);
  const [analysis, setAnalysis] = useState<IncidentAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [showLimitations, setShowLimitations] = useState(false);

  // Sandbox state
  const [sandboxTitle, setSandboxTitle] = useState(PRESET_SCENARIOS[0].title);
  const [sandboxCategory, setSandboxCategory] = useState(PRESET_SCENARIOS[0].category);
  const [sandboxDescription, setSandboxDescription] = useState(PRESET_SCENARIOS[0].description);
  const [sandboxSystems, setSandboxSystems] = useState(PRESET_SCENARIOS[0].systems);
  const [sandboxAnalysis, setSandboxAnalysis] = useState<IncidentAnalysis | null>(null);
  const [sandboxRunning, setSandboxRunning] = useState(false);
  const [sandboxError, setSandboxError] = useState('');

  // 1. Initial Load: Fetch incidents list
  useEffect(() => {
    async function init() {
      setLoading(true);
      setError('');
      try {
        const res = await incidentApi.list({ pageSize: 50 }, user?.id, user?.role, token ?? undefined);
        if (res.ok && res.data) {
          const list = res.data.data;
          setIncidents(list);
          const targetId = routeIncidentId || searchParams.get('id') || (list.length > 0 ? list[0].id : '');
          if (targetId) {
            setSelectedId(targetId);
            await loadIncidentAnalysis(targetId);
          } else {
            setActiveTab('sandbox');
          }
        }
      } catch (err: any) {
        setError(err?.message || 'Failed to initialize incident list');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [routeIncidentId, user?.id, user?.role, token]);

  // 2. Load analysis for a specific incident
  async function loadIncidentAnalysis(id: string) {
    if (!id) return;
    setError('');
    const [incRes, anaRes] = await Promise.all([
      incidentApi.get(id, token ?? undefined),
      incidentApi.getAnalysis(id, token ?? undefined),
    ]);
    if (incRes.ok && incRes.data) {
      setIncident(incRes.data);
    } else {
      setError(incRes.error?.message || 'Incident record could not be retrieved');
    }
    if (anaRes.ok && anaRes.data) {
      setAnalysis(anaRes.data);
    } else {
      setAnalysis(null);
    }
  }

  // 3. Switch selected incident
  async function handleSelectIncident(id: string) {
    setSelectedId(id);
    setSearchParams({ id });
    setLoading(true);
    await loadIncidentAnalysis(id);
    setLoading(false);
  }

  // 4. Re-run analysis for current incident
  async function runAnalysis() {
    if (!selectedId) return;
    setRunning(true);
    setError('');
    const res = await incidentApi.runAnalysis(selectedId, token ?? undefined);
    if (res.ok && res.data) {
      setAnalysis(res.data);
      const iRes = await incidentApi.get(selectedId, token ?? undefined);
      if (iRes.ok && iRes.data) setIncident(iRes.data);
    } else {
      setError(res.error?.message ?? 'Analysis pipeline failed');
    }
    setRunning(false);
  }

  // 5. Run Sandbox Triage
  async function runSandboxTriage() {
    if (!sandboxDescription.trim()) {
      setSandboxError('Please enter an incident description or select a preset scenario.');
      return;
    }
    setSandboxRunning(true);
    setSandboxError('');
    try {
      const res = await incidentApi.runTriage({
        title: sandboxTitle,
        description: sandboxDescription,
        category: sandboxCategory,
        affected_systems: sandboxSystems,
      }, token ?? undefined);
      if (res.ok && res.data) {
        setSandboxAnalysis(res.data);
      } else {
        setSandboxError(res.error?.message || 'Sandbox triage failed');
      }
    } catch (err: any) {
      setSandboxError(err?.message || 'An error occurred during triage');
    } finally {
      setSandboxRunning(false);
    }
  }

  function applyPreset(preset: typeof PRESET_SCENARIOS[0]) {
    setSandboxTitle(preset.title);
    setSandboxCategory(preset.category);
    setSandboxDescription(preset.description);
    setSandboxSystems(preset.systems);
    setSandboxAnalysis(null);
    setSandboxError('');
  }

  if (loading && !incident && incidents.length === 0) {
    return <LoadingScreen text="Connecting to CyberShield AI Copilot…" />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Top Copilot Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        paddingBottom: '0.75rem',
        borderBottom: '1px solid var(--border-default)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="sidebar-logo-icon" style={{ width: 34, height: 34, borderRadius: 'var(--radius-sm)' }}>
            <Bot size={18} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>
              Cyber Incident Copilot
            </h1>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Explainable ML triage, indicator extraction & containment prioritization
            </span>
          </div>
        </div>

        {/* Tab switch */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-surface)', padding: '0.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)' }}>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'case' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setActiveTab('case')}
            style={{ fontSize: '0.75rem' }}
          >
            <FileSearch size={13} /> Active Cases ({incidents.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'sandbox' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setActiveTab('sandbox')}
            style={{ fontSize: '0.75rem' }}
          >
            <Sparkles size={13} /> Live Triage Sandbox
          </button>
        </div>
      </div>

      {/* Mode 1: Case Assessment */}
      {activeTab === 'case' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Incident Selector Controls */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            padding: '0.75rem 1rem',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: 260 }}>
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                Select Incident:
              </span>
              {incidents.length > 0 ? (
                <select
                  value={selectedId}
                  onChange={(e) => handleSelectIncident(e.target.value)}
                  className="form-input"
                  style={{ fontSize: '0.8125rem', padding: '0.35rem 0.6rem', flex: 1, maxWidth: 520 }}
                  id="copilot-incident-picker"
                >
                  {incidents.map((inc) => (
                    <option key={inc.id} value={inc.id}>
                      #{inc.reportNumber} — {inc.title} ({inc.category})
                    </option>
                  ))}
                </select>
              ) : (
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                  No reported incidents in repository. Use the Sandbox to test triage.
                </span>
              )}
            </div>

            {incident && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={runAnalysis}
                  loading={running}
                  disabled={running}
                  id="regenerate-analysis-btn"
                >
                  <RefreshCw size={13} /> {analysis ? 'Re-run Pipeline' : 'Run Copilot Triage'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate(`/incidents/${incident.id}`)}
                >
                  Case Details
                </Button>
              </div>
            )}
          </div>

          {/* Model Status Bar */}
          {analysis && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.625rem 1rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.75rem',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: analysis.status === 'complete' ? 'var(--color-success)' : 'var(--color-medium)',
                }} />
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                  {analysis.status === 'complete' ? 'Analysis Complete' : 'Manual SOC Review Requested'}
                </span>
                <span style={{ color: 'var(--border-strong)' }}>|</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                  Model: CyberShield-NLP-TFIDF-v1.0
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
                <span>Analyzed: {formatDateTime(analysis.generatedAt)}</span>
                {analysis.analystReviewStatus === 'reviewed' && (
                  <span style={{ color: 'var(--color-success-text)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Shield size={12} /> SOC Confirmed
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Empty State if No Analysis Yet */}
          {!analysis && !running && incident && (
            <div className="card">
              <EmptyState
                icon={<Bot size={28} />}
                title="Analysis not yet executed for this case"
                description={`Run the AI incident copilot to perform NLP text classification, extract indicators, and generate prioritized remediation for "${incident.title}".`}
                action={
                  <Button onClick={runAnalysis} id="copilot-run-analysis-btn">
                    <Bot size={14} /> Run Incident Analysis
                  </Button>
                }
              />
            </div>
          )}

          {/* Running State */}
          {running && (
            <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
              <div className="spinner" style={{ width: 28, height: 28, borderWidth: 3, margin: '0 auto 1rem' }} />
              <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                Executing Copilot Analysis Pipeline…
              </div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Extracting lexical features, assessing severity policy, and generating response checklist.
              </div>
            </div>
          )}

          {error && (
            <Alert variant="danger" icon={<AlertCircle size={15} />}>
              {error}
            </Alert>
          )}

          {/* Structured Workspace Layout */}
          {analysis && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)', gap: '1.25rem', alignItems: 'start' }}>
              {/* Left Column: Triage Findings */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Assessment Card */}
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)' }}>
                      Threat Assessment
                    </span>
                    <span className="badge badge-info">NLP Evaluated</span>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1.25rem' }}>
                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Predicted Category</div>
                      <CategoryBadge category={analysis.predictedCategory} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Assigned Severity</div>
                      <SeverityBadge severity={analysis.predictedSeverity} />
                    </div>
                  </div>

                  {analysis.confidenceScore !== undefined && (
                    <div style={{ marginBottom: '1.25rem' }}>
                      <ConfidenceBar score={analysis.confidenceScore} />
                    </div>
                  )}

                  <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.375rem' }}>
                      Triage Rationale & Assessment
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                      {analysis.plainLanguageExplanation}
                    </div>
                  </div>
                </div>

                {/* Extracted Observable Indicators */}
                {analysis.suspiciousIndicators.length > 0 && (
                  <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.875rem' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)' }}>
                        Observed Indicators ({analysis.suspiciousIndicators.length})
                      </span>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>Isolated Lexical Extraction</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                      {analysis.suspiciousIndicators.map((ind, i) => (
                        <div
                          key={i}
                          style={{
                            padding: '0.75rem',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--bg-hover)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                            <span style={{
                              fontSize: '0.6875rem',
                              fontWeight: 600,
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                              color: 'var(--color-critical-text)',
                            }}>
                              {ind.type}
                            </span>
                            <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                              {ind.note}
                            </span>
                          </div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem', color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                            {ind.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Analyst Note */}
                {analysis.analystComment && (
                  <div className="card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <Shield size={14} style={{ color: 'var(--color-accent)' }} />
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)' }}>
                        Analyst Comment
                      </span>
                    </div>
                    <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                      {analysis.analystComment}
                    </p>
                  </div>
                )}
              </div>

              {/* Right Column: Actions & Uncertainty */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Safety Checklist */}
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.875rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      <CheckCircle size={15} style={{ color: 'var(--color-success)' }} />
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        Prioritized Containment Checklist
                      </span>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {analysis.recommendedActions.filter((a) => a.completed).length}/{analysis.recommendedActions.length} completed
                    </span>
                  </div>

                  {analysis.status === 'insufficient_evidence' && (
                    <Alert variant="warning" icon={<AlertTriangle size={14} />} style={{ marginBottom: '0.875rem' }}>
                      Description contained limited detail. General containment steps are recommended while a SOC analyst performs manual verification.
                    </Alert>
                  )}

                  <div className="checklist">
                    {analysis.recommendedActions.map((action, i) => (
                      <ActionItem key={action.id} action={action} index={i} />
                    ))}
                  </div>
                </div>

                {/* Limitations & Uncertainty Accordion */}
                <div className="card" style={{ padding: '0.875rem 1.25rem' }}>
                  <button
                    type="button"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-primary)',
                      padding: 0,
                    }}
                    onClick={() => setShowLimitations(!showLimitations)}
                    id="toggle-limitations"
                    aria-expanded={showLimitations}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', fontWeight: 600 }}>
                      <Info size={14} style={{ color: 'var(--text-muted)' }} />
                      <span>Uncertainty & Model Boundaries</span>
                    </div>
                    {showLimitations ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>

                  {showLimitations && (
                    <div style={{ marginTop: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
                      {analysis.limitations.map((lim, i) => (
                        <div key={i} style={{ display: 'flex', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                          <span style={{ color: 'var(--color-medium-text)', flexShrink: 0 }}>•</span>
                          <span>{lim}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mode 2: Live Triage Sandbox */}
      {activeTab === 'sandbox' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <div style={{ marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                Real-Time AI Incident Triage Sandbox
              </h3>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Evaluate raw incident descriptions, phishing email bodies, suspicious URLs, or system alerts directly against the trained NLP classifier.
              </p>
            </div>

            {/* Presets */}
            <div style={{ marginBottom: '1.25rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
                Load Sample Scenario Preset:
              </span>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {PRESET_SCENARIOS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => applyPreset(preset)}
                    style={{ fontSize: '0.75rem' }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Form */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)', gap: '0.875rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="sandbox-title">Incident Title</label>
                  <input
                    id="sandbox-title"
                    type="text"
                    className="form-input"
                    value={sandboxTitle}
                    onChange={(e) => setSandboxTitle(e.target.value)}
                    placeholder="e.g. Suspicious wire request or account lock"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="sandbox-systems">Affected Systems / Observables</label>
                  <input
                    id="sandbox-systems"
                    type="text"
                    className="form-input"
                    value={sandboxSystems}
                    onChange={(e) => setSandboxSystems(e.target.value)}
                    placeholder="e.g. Workstation 104, Outlook 365"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="sandbox-desc">
                  Incident Narrative & Observable Evidence
                </label>
                <textarea
                  id="sandbox-desc"
                  className="form-textarea"
                  rows={4}
                  value={sandboxDescription}
                  onChange={(e) => setSandboxDescription(e.target.value)}
                  placeholder="Paste email text, URL links, log messages, or user observations here…"
                />
              </div>

              {sandboxError && (
                <Alert variant="danger" icon={<AlertCircle size={15} />}>
                  {sandboxError}
                </Alert>
              )}

              <div>
                <Button
                  onClick={runSandboxTriage}
                  loading={sandboxRunning}
                  disabled={sandboxRunning}
                  id="sandbox-triage-btn"
                >
                  <Play size={14} /> Run Live Copilot Assessment
                </Button>
              </div>
            </div>
          </div>

          {/* Sandbox Results */}
          {sandboxAnalysis && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)', gap: '1.25rem', alignItems: 'start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)' }}>
                      Triage Assessment Result
                    </span>
                    <span className="badge badge-info">NLP Evaluated</span>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1.25rem' }}>
                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Predicted Category</div>
                      <CategoryBadge category={sandboxAnalysis.predictedCategory} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Assigned Severity</div>
                      <SeverityBadge severity={sandboxAnalysis.predictedSeverity} />
                    </div>
                  </div>

                  {sandboxAnalysis.confidenceScore !== undefined && (
                    <div style={{ marginBottom: '1.25rem' }}>
                      <ConfidenceBar score={sandboxAnalysis.confidenceScore} />
                    </div>
                  )}

                  <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.375rem' }}>
                      Triage Rationale & Assessment
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                      {sandboxAnalysis.plainLanguageExplanation}
                    </div>
                  </div>
                </div>

                {sandboxAnalysis.suspiciousIndicators.length > 0 && (
                  <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.875rem' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)' }}>
                        Observed Indicators ({sandboxAnalysis.suspiciousIndicators.length})
                      </span>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>Isolated Lexical Extraction</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                      {sandboxAnalysis.suspiciousIndicators.map((ind, i) => (
                        <div
                          key={i}
                          style={{
                            padding: '0.75rem',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--bg-hover)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                            <span style={{
                              fontSize: '0.6875rem',
                              fontWeight: 600,
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                              color: 'var(--color-critical-text)',
                            }}>
                              {ind.type}
                            </span>
                            <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                              {ind.note}
                            </span>
                          </div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8125rem', color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                            {ind.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.875rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      <CheckCircle size={15} style={{ color: 'var(--color-success)' }} />
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        Prioritized Containment Checklist
                      </span>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {sandboxAnalysis.recommendedActions.length} actions generated
                    </span>
                  </div>

                  <div className="checklist">
                    {sandboxAnalysis.recommendedActions.map((action, i) => (
                      <ActionItem key={action.id} action={action} index={i} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
