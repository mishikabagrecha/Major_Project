import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bot,
  Send,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  ChevronRight,
  Info,
  RefreshCw,
  Sparkles,
  HelpCircle,
  PhoneCall,
  FileText,
  XCircle,
  ArrowRight,
  Shield,
  Clock,
  ExternalLink,
  CheckSquare,
  Square,
  Flame,
  Lock,
  UserCheck,
  KeyRound,
  Globe,
  HardDrive,
  FileWarning,
  AlertOctagon
} from 'lucide-react';
import { Button, Alert, LoadingScreen } from '@/components/ui';
import { incidentApi } from '@/services/apiClient';
import { useAuthStore } from '@/store/authStore';
import type { Incident, IncidentAnalysis, RecommendedAction } from '@/types';

interface SuggestedScenario {
  id: string;
  label: string;
  category: string;
  icon: any;
  prompt: string;
}

const SCENARIOS: SuggestedScenario[] = [
  {
    id: 'phishing',
    label: 'Phishing & Impersonation',
    category: 'phishing',
    icon: Globe,
    prompt: 'I received an urgent email from an unknown sender claiming my university account will be suspended in 2 hours unless I verify my credentials at a login link.',
  },
  {
    id: 'otp_theft',
    label: 'OTP & Credential Theft',
    category: 'credential_theft',
    icon: KeyRound,
    prompt: 'I accidentally shared an SMS OTP and my primary account password with someone who claimed to be university IT support calling my phone.',
  },
  {
    id: 'account_hacked',
    label: 'Account Compromise',
    category: 'account_compromise',
    icon: Lock,
    prompt: 'Someone accessed my account without authorization, and I discovered unfamiliar email forwarding rules or my password was changed.',
  },
  {
    id: 'financial_fraud',
    label: 'Financial Fraud & Scams',
    category: 'financial_fraud',
    icon: AlertOctagon,
    prompt: 'I received an urgent email claiming to be from my department head asking me to purchase gift cards or execute an unexpected wire transfer.',
  },
  {
    id: 'malware',
    label: 'Malware & Ransomware',
    category: 'malware',
    icon: HardDrive,
    prompt: 'My computer files were suddenly renamed with .crypt_locked extensions and a README ransom note appeared on the desktop demanding payment.',
  },
  {
    id: 'unauthorized_access',
    label: 'Unauthorized Access',
    category: 'unauthorized_access',
    icon: UserCheck,
    prompt: 'Security logs recorded an impossible travel alert showing a login from Romania while I was logged in on campus in California.',
  },
  {
    id: 'data_exposure',
    label: 'Data Exposure & Leak',
    category: 'data_exposure',
    icon: FileWarning,
    prompt: 'A Google Drive link containing confidential student records, grading sheets, and passwords was accidentally set to "anyone with the link can view".',
  },
  {
    id: 'suspicious_link',
    label: 'Suspicious Link Check',
    category: 'suspicious_link',
    icon: Shield,
    prompt: 'I clicked on a suspicious link received in an SMS. I want to know if my device is safe and what steps I should take next.',
  },
];

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  timestamp: Date;
  analysis?: IncidentAnalysis;
  followUps?: string[];
  incidentId?: string;
}

export default function CopilotPage() {
  const { incidentId: routeIncidentId } = useParams<{ incidentId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, token } = useAuthStore();

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [activeIncident, setActiveIncident] = useState<Incident | null>(null);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>(
    routeIncidentId || searchParams.get('id') || ''
  );

  const [loading, setLoading] = useState(false);
  const [inputText, setInputText] = useState('');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [escalating, setEscalating] = useState(false);
  const [savingIncident, setSavingIncident] = useState(false);
  const [successNotice, setSuccessNotice] = useState('');

  // Conversation history
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: "Tell me what happened. I'll help you understand the risk, explain suspicious indicators, and guide you through an incident-specific response plan.",
      timestamp: new Date(),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, running]);

  // Load user's incidents for case picker
  useEffect(() => {
    async function fetchCases() {
      const res = await incidentApi.list({ pageSize: 40 }, user?.id, user?.role, token ?? undefined);
      if (res.ok && res.data) {
        setIncidents(res.data.data);
      }
    }
    fetchCases();
  }, [user?.id, user?.role, token]);

  // Load case if specified in query or params
  useEffect(() => {
    const targetId = routeIncidentId || searchParams.get('id');
    if (!targetId) {
      setActiveIncident(null);
      return;
    }

    async function loadCase(id: string) {
      setLoading(true);
      setError('');
      const [incRes, anaRes] = await Promise.all([
        incidentApi.get(id, token ?? undefined),
        incidentApi.getAnalysis(id, token ?? undefined),
      ]);
      setLoading(false);

      if (incRes.ok && incRes.data) {
        const inc = incRes.data;
        setActiveIncident(inc);
        const analysisData = anaRes.ok && anaRes.data ? anaRes.data : undefined;

        setMessages([
          {
            id: 'case_loaded',
            sender: 'assistant',
            text: `Currently investigating Case #${inc.reportNumber}: "${inc.title}". Here is our verified threat assessment, observable indicators, and current response checklist.`,
            timestamp: new Date(),
            analysis: analysisData,
            incidentId: inc.id,
            followUps: analysisData?.followUpQuestions?.length
              ? analysisData.followUpQuestions
              : [
                  'What should I avoid doing right now?',
                  'How long does the security team take to review?',
                  'Should I reset my passwords immediately?'
                ]
          }
        ]);
      } else {
        setError(incRes.error?.message || 'Could not load the specified incident.');
      }
    }
    loadCase(targetId);
  }, [routeIncidentId, searchParams, token]);

  // Handle incoming prompt parameter from Link & Message Scanner
  useEffect(() => {
    const promptParam = searchParams.get('prompt') || searchParams.get('q');
    if (promptParam && !running) {
      handleSendQuery(promptParam);
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('prompt');
      newParams.delete('q');
      setSearchParams(newParams, { replace: true });
    }
  }, [searchParams]);

  // Send query to Copilot
  async function handleSendQuery(textToSend?: string) {
    const text = (textToSend || inputText).trim();
    if (!text || running) return;

    setInputText('');
    setError('');
    setSuccessNotice('');

    // Append user message
    const userMsg: ChatMessage = {
      id: String(Date.now()),
      sender: 'user',
      text,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setRunning(true);

    try {
      // If linked to an incident, save user note to incident conversation history in backend
      if (activeIncident?.id) {
        incidentApi.addNote(activeIncident.id, `User prompt: ${text}`, false, token ?? undefined).catch(() => {});
      }

      // Maintain multi-turn context by including brief prior user context if available
      const conversationContext = messages
        .filter((m) => m.sender === 'user')
        .map((m) => m.text)
        .slice(-2)
        .join('; ');

      const combinedDescription = conversationContext ? `${conversationContext}. Current update: ${text}` : text;

      const res = await incidentApi.runTriage(
        {
          title: text.slice(0, 45) + (text.length > 45 ? '...' : ''),
          description: combinedDescription,
          category: activeIncident?.category,
          affected_systems: activeIncident?.affectedSystems,
        },
        token ?? undefined
      );

      if (res.ok && res.data) {
        const analysis = res.data;

        // Use backend-generated contextual follow-up questions or fallbacks
        const followUps = analysis.followUpQuestions && analysis.followUpQuestions.length > 0
          ? analysis.followUpQuestions
          : [
              'What should I avoid doing right now?',
              'When should I contact the security helpline (1930)?',
              'Can I escalate this report to campus security?'
            ];

        const botReply: ChatMessage = {
          id: String(Date.now() + 1),
          sender: 'assistant',
          text: `I've analyzed your situation using our security policy. Here is our assessment, observable indicators, and your step-by-step response plan:`,
          timestamp: new Date(),
          analysis,
          followUps,
          incidentId: activeIncident?.id,
        };
        setMessages((prev) => [...prev, botReply]);
      } else {
        setError(res.error?.message || 'We could not connect to the security analysis service. Please try again.');
      }
    } catch (err: any) {
      setError(err?.message || 'An error occurred during analysis.');
    } finally {
      setRunning(false);
    }
  }

  // Handle toggling response actions
  async function handleToggleAction(actionId: string, currentCompleted: boolean, messageId: string) {
    const newCompleted = !currentCompleted;

    // Update local message state immediately
    setMessages((prevMessages) =>
      prevMessages.map((msg) => {
        if (msg.id === messageId && msg.analysis) {
          const updatedActions = msg.analysis.recommendedActions.map((act) =>
            act.id === actionId ? { ...act, completed: newCompleted } : act
          );
          return {
            ...msg,
            analysis: {
              ...msg.analysis,
              recommendedActions: updatedActions,
            },
          };
        }
        return msg;
      })
    );

    // If linked to an incident, persist in DB
    if (activeIncident?.id) {
      const res = await incidentApi.toggleRecommendation(
        activeIncident.id,
        actionId,
        newCompleted,
        token ?? undefined
      );
      if (res.ok) {
        setSuccessNotice('Response action checklist updated.');
      }
    }
  }

  // Handle escalating incident to security team
  async function handleEscalate(message?: ChatMessage) {
    if (escalating) return;
    setEscalating(true);
    setError('');
    setSuccessNotice('');

    try {
      if (activeIncident?.id) {
        // Escalate existing incident
        const res = await incidentApi.escalate(
          activeIncident.id,
          'User requested urgent SOC security team intervention from AI Copilot',
          token ?? undefined
        );

        if (res.ok && res.data) {
          setActiveIncident(res.data);
          setSuccessNotice(`Incident #${res.data.reportNumber} has been escalated to the SOC Security Team with elevated priority.`);
        } else {
          setError(res.error?.message || 'Could not escalate incident. Please try again.');
        }
      } else {
        // Create incident from current Copilot investigation and escalate
        const lastUserMsg = messages.filter((m) => m.sender === 'user').pop()?.text || 'Incident reported via AI Copilot';
        const lastAnalysis = message?.analysis || messages.filter((m) => m.analysis).pop()?.analysis;

        const res = await incidentApi.createFromTriage(
          {
            title: lastUserMsg.slice(0, 60),
            description: lastUserMsg,
            category: (lastAnalysis?.predictedCategory as string) || 'other',
            severity: (lastAnalysis?.predictedSeverity as string) || 'high',
            user_context: messages.map((m) => `${m.sender.toUpperCase()}: ${m.text}`).join('\n'),
            escalate_now: true,
          },
          token ?? undefined
        );

        if (res.ok && res.data) {
          const newInc = res.data.incident;
          setActiveIncident(newInc);
          setSelectedIncidentId(newInc.id);
          setSearchParams({ id: newInc.id });
          setIncidents((prev) => [newInc, ...prev]);
          setSuccessNotice(`Official report #${newInc.reportNumber} created and escalated to the SOC Security Team.`);
        } else {
          setError(res.error?.message || 'Could not create official incident. Please try again.');
        }
      }
    } catch (err: any) {
      setError(err?.message || 'An error occurred during escalation.');
    } finally {
      setEscalating(false);
    }
  }

  // Handle saving triage session as an official incident
  async function handleSaveAsIncident(message?: ChatMessage) {
    if (savingIncident) return;
    setSavingIncident(true);
    setError('');
    setSuccessNotice('');

    try {
      const lastUserMsg = messages.filter((m) => m.sender === 'user').pop()?.text || 'Incident reported via AI Copilot';
      const lastAnalysis = message?.analysis || messages.filter((m) => m.analysis).pop()?.analysis;

      const res = await incidentApi.createFromTriage(
        {
          title: lastUserMsg.slice(0, 60),
          description: lastUserMsg,
          category: (lastAnalysis?.predictedCategory as string) || 'other',
          severity: (lastAnalysis?.predictedSeverity as string) || 'medium',
          user_context: messages.map((m) => `${m.sender.toUpperCase()}: ${m.text}`).join('\n'),
          escalate_now: false,
        },
        token ?? undefined
      );

      if (res.ok && res.data) {
        const newInc = res.data.incident;
        setActiveIncident(newInc);
        setSelectedIncidentId(newInc.id);
        setSearchParams({ id: newInc.id });
        setIncidents((prev) => [newInc, ...prev]);
        setSuccessNotice(`Saved successfully as official report #${newInc.reportNumber}. You can now track your response steps.`);
      } else {
        setError(res.error?.message || 'Could not save incident. Please try again.');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to save incident report.');
    } finally {
      setSavingIncident(false);
    }
  }

  function handleSelectIncident(incId: string) {
    setSelectedIncidentId(incId);
    if (incId) {
      setSearchParams({ id: incId });
    } else {
      setSearchParams({});
      setActiveIncident(null);
      setMessages([
        {
          id: 'welcome',
          sender: 'assistant',
          text: "Tell me what happened. I'll help you understand the risk, explain suspicious indicators, and guide you through an incident-specific response plan.",
          timestamp: new Date(),
        },
      ]);
    }
  }

  return (
    <div style={{ maxWidth: '980px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-primary)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}>
              <Bot size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h1 style={{ fontSize: '1.375rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>
                  AI Security Assistant
                </h1>
                {activeIncident && (
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '0.2rem 0.6rem',
                    borderRadius: '12px',
                    background: (activeIncident.severity === 'critical' || activeIncident.severity === 'high') ? 'rgba(229, 72, 77, 0.15)' : 'rgba(48, 164, 108, 0.15)',
                    color: (activeIncident.severity === 'critical' || activeIncident.severity === 'high') ? 'var(--color-danger)' : 'var(--color-success)',
                    border: '1px solid currentColor',
                  }}>
                    #{activeIncident.reportNumber} • {activeIncident.status.replace(/_/g, ' ').toUpperCase()}
                  </span>
                )}
              </div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: 0, marginTop: '0.2rem' }}>
                Natural-language triage, observable indicator detection, and guided response plans.
              </p>
            </div>
          </div>
        </div>

        {/* Case Selector and Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexWrap: 'wrap' }}>
          {incidents.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Case:</span>
              <select
                className="form-input"
                style={{ width: 'auto', padding: '0.35rem 0.75rem', fontSize: '0.8125rem' }}
                value={selectedIncidentId}
                onChange={(e) => handleSelectIncident(e.target.value)}
              >
                <option value="">Start new investigation…</option>
                {incidents.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    #{inc.reportNumber} — {inc.title.slice(0, 30)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeIncident ? (
            <Button
              variant="danger"
              size="sm"
              loading={escalating}
              onClick={() => handleEscalate()}
              title="Escalate this incident directly to human SOC security analysts"
            >
              <Flame size={14} /> Escalate to Security Team
            </Button>
          ) : (
            messages.some((m) => m.analysis) && (
              <Button
                variant="secondary"
                size="sm"
                loading={savingIncident}
                onClick={() => handleSaveAsIncident()}
                title="Save this conversation as an official incident record"
              >
                <FileText size={14} /> Save to My Reports
              </Button>
            )
          )}
        </div>
      </div>

      {/* Success Banner */}
      {successNotice && (
        <Alert variant="success" icon={<CheckCircle2 size={16} />}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <span>{successNotice}</span>
            <button
              type="button"
              onClick={() => setSuccessNotice('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: '0.875rem' }}
            >
              ×
            </button>
          </div>
        </Alert>
      )}

      {/* Error Banner */}
      {error && (
        <Alert variant="danger" icon={<AlertTriangle size={15} />}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '1rem', flexWrap: 'wrap' }}>
            <span>{error}</span>
            {(error.toLowerCase().includes('session') || error.toLowerCase().includes('token') || error.toLowerCase().includes('auth')) && (
              <Button size="sm" variant="secondary" onClick={() => navigate('/login')}>
                Sign In Again
              </Button>
            )}
          </div>
        </Alert>
      )}

      {loading ? (
        <LoadingScreen text="Loading security case details and analysis…" />
      ) : (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: '520px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
        }}>
          {/* Messages Container */}
          <div style={{
            flex: 1,
            padding: '1.5rem',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
          }}>
            {messages.map((msg) => {
              const analysis = msg.analysis;
              const actions = analysis?.recommendedActions || [];
              const completedActions = actions.filter((a) => a.completed).length;
              const progressPct = actions.length > 0 ? Math.round((completedActions / actions.length) * 100) : 0;

              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  }}
                >
                  {/* Sender Label */}
                  <span style={{
                    fontSize: '0.6875rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    color: 'var(--text-muted)',
                    marginBottom: '0.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}>
                    {msg.sender === 'user' ? (
                      <span>You</span>
                    ) : (
                      <>
                        <Bot size={12} style={{ color: 'var(--color-primary)' }} />
                        <span>CyberShield Security Assistant</span>
                      </>
                    )}
                  </span>

                  {/* Message Bubble */}
                  <div style={{
                    maxWidth: '88%',
                    background: msg.sender === 'user' ? 'var(--color-primary)' : 'var(--bg-surface)',
                    color: msg.sender === 'user' ? '#FFFFFF' : 'var(--text-primary)',
                    padding: '1.125rem 1.35rem',
                    borderRadius: msg.sender === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                    border: msg.sender === 'user' ? 'none' : '1px solid var(--border-default)',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                  }}>
                    <p style={{ fontSize: '0.9375rem', lineHeight: 1.55, margin: 0 }}>
                      {msg.text}
                    </p>

                    {/* Render Full Structured Incident Assessment if analysis present */}
                    {analysis && (
                      <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem', color: 'var(--text-primary)' }}>
                        {/* 1. Threat Category & Severity Header */}
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '0.75rem',
                          padding: '0.875rem 1.125rem',
                          borderRadius: 'var(--radius-md)',
                          background: analysis.predictedSeverity === 'critical' || analysis.predictedSeverity === 'high'
                            ? 'rgba(229, 72, 77, 0.1)'
                            : 'rgba(245, 166, 35, 0.1)',
                          border: analysis.predictedSeverity === 'critical' || analysis.predictedSeverity === 'high'
                            ? '1px solid rgba(229, 72, 77, 0.3)'
                            : '1px solid rgba(245, 166, 35, 0.3)',
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                            <AlertTriangle size={20} style={{
                              color: analysis.predictedSeverity === 'critical' || analysis.predictedSeverity === 'high'
                                ? 'var(--color-danger)'
                                : 'var(--color-warning)'
                            }} />
                            <div>
                              <div style={{ fontSize: '0.9375rem', fontWeight: 600 }}>
                                {analysis.threatCategoryTitle || analysis.predictedCategory.replace(/_/g, ' ').toUpperCase()}
                              </div>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                Assessed Threat Level: <strong style={{ textTransform: 'uppercase' }}>{analysis.predictedSeverity}</strong>
                              </span>
                            </div>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <span style={{
                              fontSize: '0.6875rem',
                              fontWeight: 600,
                              padding: '0.2rem 0.5rem',
                              borderRadius: '4px',
                              background: 'var(--bg-card)',
                              border: '1px solid var(--border-default)',
                              color: 'var(--text-muted)'
                            }}>
                              {analysis.isRuleBasedFallback ? 'Transparent Policy Rules' : (analysis.modelVersion || 'CyberShield AI')}
                            </span>
                            {analysis.confidenceScore !== undefined && (
                              <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                                Confidence: {Math.round(analysis.confidenceScore * 100)}%
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 2. What We Detected & Summary */}
                        <div style={{ background: 'var(--bg-base)', padding: '0.875rem 1.125rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '0.375rem' }}>
                            Analysis Summary & Rationale
                          </span>
                          <p style={{ fontSize: '0.875rem', lineHeight: 1.55, margin: 0, color: 'var(--text-primary)', whiteSpace: 'pre-line' }}>
                            {analysis.plainLanguageExplanation}
                          </p>
                        </div>

                        {/* 3. Observable Evidence & Suspicious Indicators */}
                        {analysis.suspiciousIndicators && analysis.suspiciousIndicators.length > 0 && (
                          <div style={{ background: 'var(--bg-base)', padding: '0.875rem 1.125rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
                              Observable Suspicious Indicators:
                            </span>
                            <ul style={{ paddingLeft: '1.25rem', margin: 0, fontSize: '0.8125rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', color: 'var(--text-secondary)' }}>
                              {analysis.suspiciousIndicators.map((ind: any, i: number) => (
                                <li key={i}>
                                  <strong style={{ color: 'var(--text-primary)' }}>[{ind.type?.toUpperCase()}]</strong> {ind.value || ind.note}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* 4. Incident-Specific Response Plan with Progress Tracking */}
                        {actions.length > 0 && (
                          <div style={{
                            background: 'rgba(48, 164, 108, 0.06)',
                            border: '1px solid rgba(48, 164, 108, 0.25)',
                            borderRadius: 'var(--radius-md)',
                            padding: '1rem 1.125rem',
                          }}>
                            {/* Checklist Header & Progress */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                                <CheckCircle2 size={17} /> Incident Response Plan
                              </span>
                              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                                {completedActions} of {actions.length} completed ({progressPct}%)
                              </span>
                            </div>

                            {/* Progress bar */}
                            <div style={{ width: '100%', height: '6px', background: 'rgba(0,0,0,0.08)', borderRadius: '3px', overflow: 'hidden', marginBottom: '0.875rem' }}>
                              <div style={{ width: `${progressPct}%`, height: '100%', background: 'var(--color-success)', transition: 'width 0.3s ease' }} />
                            </div>

                            {/* Interactive Checklist Items */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {actions.map((act) => (
                                <div
                                  key={act.id}
                                  onClick={() => handleToggleAction(act.id, !!act.completed, msg.id)}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: '0.625rem',
                                    padding: '0.5rem 0.625rem',
                                    borderRadius: 'var(--radius-sm)',
                                    background: act.completed ? 'rgba(48, 164, 108, 0.12)' : 'var(--bg-card)',
                                    border: '1px solid var(--border-default)',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease',
                                  }}
                                >
                                  <div style={{ marginTop: '0.125rem', color: act.completed ? 'var(--color-success)' : 'var(--text-muted)' }}>
                                    {act.completed ? <CheckSquare size={17} /> : <Square size={17} />}
                                  </div>
                                  <div style={{ flex: 1 }}>
                                    <span style={{
                                      fontSize: '0.8125rem',
                                      fontWeight: 500,
                                      color: act.completed ? 'var(--text-muted)' : 'var(--text-primary)',
                                      textDecoration: act.completed ? 'line-through' : 'none',
                                      display: 'block'
                                    }}>
                                      {act.action}
                                    </span>
                                    <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                                      {act.detail}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 5. What to Avoid & Safety Advisory */}
                        <div style={{
                          background: 'rgba(229, 72, 77, 0.06)',
                          border: '1px solid rgba(229, 72, 77, 0.22)',
                          borderRadius: 'var(--radius-md)',
                          padding: '0.875rem 1.125rem',
                        }}>
                          <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-danger)', display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.375rem' }}>
                            <XCircle size={16} /> Critical Rules & What to Avoid:
                          </span>
                          <ul style={{ paddingLeft: '1.25rem', margin: 0, fontSize: '0.8125rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', color: 'var(--text-secondary)' }}>
                            <li>Never enter or share passwords, verification codes, or bank OTPs with anyone.</li>
                            <li>Do not click unknown links or execute unverified software.</li>
                            <li>Do not power off or reboot during active ransomware infection (preserves memory forensics).</li>
                            <li>Never pay ransoms or negotiate directly with attackers.</li>
                          </ul>
                          {analysis.safeGuidanceNotice && (
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0.5rem 0 0 0', fontStyle: 'italic' }}>
                              {analysis.safeGuidanceNotice}
                            </p>
                          )}
                        </div>

                        {/* 6. Escalation & Action Bar */}
                        <div style={{
                          background: 'var(--bg-base)',
                          border: '1px solid var(--border-default)',
                          borderRadius: 'var(--radius-md)',
                          padding: '0.875rem 1.125rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '0.75rem',
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <PhoneCall size={16} style={{ color: 'var(--color-primary)' }} />
                            <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                              Cyber Crime / Financial Helpline: <strong>1930</strong> (Free 24/7)
                            </span>
                          </div>

                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            {!activeIncident && (
                              <Button
                                size="sm"
                                variant="secondary"
                                loading={savingIncident}
                                onClick={() => handleSaveAsIncident(msg)}
                              >
                                <FileText size={13} /> Save Report
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="danger"
                              loading={escalating}
                              onClick={() => handleEscalate(msg)}
                            >
                              <Flame size={13} /> Escalate to Security Team
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Contextual Follow-up Chips */}
                  {msg.followUps && msg.followUps.length > 0 && (
                    <div style={{
                      marginTop: '0.625rem',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                      maxWidth: '88%',
                    }}>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', width: '100%' }}>
                        Suggested Follow-up Questions:
                      </span>
                      {msg.followUps.map((fu, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSendQuery(fu)}
                          style={{
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border-default)',
                            borderRadius: '16px',
                            padding: '0.35rem 0.8rem',
                            fontSize: '0.75rem',
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {fu}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {running && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
                <Sparkles size={16} className="animate-spin" style={{ color: 'var(--color-primary)' }} />
                <span>Security Assistant is evaluating threat indicators and formulating response steps…</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Starter Scenarios (Shown when conversation is new) */}
          {messages.length === 1 && (
            <div style={{
              padding: '1rem 1.25rem',
              background: 'var(--bg-base)',
              borderTop: '1px solid var(--border-default)',
            }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '0.625rem' }}>
                Common situations to ask about:
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.5rem' }}>
                {SCENARIOS.map((s) => {
                  const IconComp = s.icon;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleSendQuery(s.prompt)}
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '0.5rem 0.75rem',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                        color: 'var(--text-primary)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        textAlign: 'left',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <IconComp size={15} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
                      <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {s.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Chat Input Bar */}
          <div style={{
            padding: '1rem 1.25rem',
            background: 'var(--bg-card)',
            borderTop: '1px solid var(--border-default)',
            display: 'flex',
            gap: '0.75rem',
          }}>
            <input
              type="text"
              className="form-input"
              placeholder="Describe what happened in plain English (e.g. 'I received a suspicious payment email', 'My account is locked')…"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendQuery();
                }
              }}
              disabled={running}
            />
            <Button
              onClick={() => handleSendQuery()}
              loading={running}
              disabled={!inputText.trim() || running}
            >
              <Send size={15} /> Send
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
