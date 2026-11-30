import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Link2,
  MessageSquareWarning,
  Mail,
  ShieldCheck,
  AlertTriangle,
  XCircle,
  HelpCircle,
  ArrowRight,
  Sparkles,
  Search,
  ExternalLink,
  Copy,
  Check,
  Shield,
  Bot,
  AlertOctagon,
  Clock,
  Database,
  Lock,
  Globe,
  KeyRound,
  FileText
} from 'lucide-react';
import { Card, Button, Alert } from '@/components/ui';
import { incidentApi } from '@/services/apiClient';

export default function CheckSuspiciousPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'link' | 'message' | 'email'>('link');

  // URL state
  const [urlInput, setUrlInput] = useState('');
  const [checkingUrl, setCheckingUrl] = useState(false);
  const [urlResult, setUrlResult] = useState<any>(null);
  const [urlError, setUrlError] = useState('');

  // SMS/WhatsApp state
  const [messageInput, setMessageInput] = useState('');
  const [messageSenderInput, setMessageSenderInput] = useState('');
  const [checkingMessage, setCheckingMessage] = useState(false);
  const [messageResult, setMessageResult] = useState<any>(null);
  const [messageError, setMessageError] = useState('');

  // Email state
  const [emailSenderInput, setEmailSenderInput] = useState('');
  const [emailSubjectInput, setEmailSubjectInput] = useState('');
  const [emailBodyInput, setEmailBodyInput] = useState('');
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [emailResult, setEmailResult] = useState<any>(null);
  const [emailError, setEmailError] = useState('');

  // URL scan
  async function handleCheckUrl() {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setUrlError('Please paste or type a web address to check.');
      return;
    }
    setUrlError('');
    setCheckingUrl(true);
    setUrlResult(null);

    const res = await incidentApi.analyzeUrl(trimmed);
    setCheckingUrl(false);

    if (res.ok && res.data) {
      setUrlResult(res.data);
    } else {
      setUrlError(res.error?.message || 'We could not analyze this link. Please check the address and try again.');
    }
  }

  // Message scan (SMS / WhatsApp)
  async function handleCheckMessage() {
    const trimmedContent = messageInput.trim();
    if (!trimmedContent) {
      setMessageError('Please paste the SMS or WhatsApp message text.');
      return;
    }
    setMessageError('');
    setCheckingMessage(true);
    setMessageResult(null);

    const res = await incidentApi.analyzeMessage({
      content: trimmedContent,
      message_type: 'sms',
      sender_info: messageSenderInput.trim() || undefined,
    });
    setCheckingMessage(false);

    if (res.ok && res.data) {
      setMessageResult(res.data);
    } else {
      setMessageError(res.error?.message || 'We could not analyze this message. Please try again.');
    }
  }

  // Email scan
  async function handleCheckEmail() {
    const trimmedBody = emailBodyInput.trim();
    if (!trimmedBody) {
      setEmailError('Please paste the email content or headers.');
      return;
    }
    setEmailError('');
    setCheckingEmail(true);
    setEmailResult(null);

    const res = await incidentApi.analyzeMessage({
      content: trimmedBody,
      message_type: 'email',
      sender_info: emailSenderInput.trim() || undefined,
      subject: emailSubjectInput.trim() || undefined,
    });
    setCheckingEmail(false);

    if (res.ok && res.data) {
      setEmailResult(res.data);
    } else {
      setEmailError(res.error?.message || 'We could not analyze this email. Please try again.');
    }
  }

  return (
    <div style={{ maxWidth: '880px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.25rem' }}>
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-primary)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <ShieldCheck size={20} />
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>
            Suspicious Link & Message Scanner
          </h1>
        </div>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0, marginTop: '0.25rem' }}>
          Safely inspect web links, SMS messages, WhatsApp chats, and email content for phishing, impersonation, and deception indicators without visiting untrusted targets.
        </p>
      </div>

      {/* Privacy Notice Banner */}
      <div style={{
        padding: '0.75rem 1rem',
        borderRadius: 'var(--radius-md)',
        background: 'rgba(59, 130, 246, 0.08)',
        border: '1px solid rgba(59, 130, 246, 0.25)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
      }}>
        <Lock size={16} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
          <strong>Privacy & Safety Guarantee:</strong> All analysis is conducted in-memory and isolated. CyberShield never sends HTTP requests to untrusted destination URLs, downloads executables, or writes submitted personal text to persistent server logs.
        </span>
      </div>

      {/* Mode Selector Tabs */}
      <div style={{
        display: 'flex',
        gap: '0.5rem',
        borderBottom: '1px solid var(--border-default)',
        paddingBottom: '0.5rem',
        flexWrap: 'wrap',
      }}>
        <button
          type="button"
          onClick={() => { setActiveTab('link'); setUrlError(''); }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.625rem 1.125rem',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: activeTab === 'link' ? 600 : 500,
            background: activeTab === 'link' ? 'var(--bg-card)' : 'transparent',
            color: activeTab === 'link' ? 'var(--color-primary)' : 'var(--text-secondary)',
            boxShadow: activeTab === 'link' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
          }}
        >
          <Link2 size={16} /> Check a Web Link (URL)
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('message'); setMessageError(''); }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.625rem 1.125rem',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: activeTab === 'message' ? 600 : 500,
            background: activeTab === 'message' ? 'var(--bg-card)' : 'transparent',
            color: activeTab === 'message' ? 'var(--color-primary)' : 'var(--text-secondary)',
            boxShadow: activeTab === 'message' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
          }}
        >
          <MessageSquareWarning size={16} /> Check SMS or WhatsApp
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('email'); setEmailError(''); }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.625rem 1.125rem',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: activeTab === 'email' ? 600 : 500,
            background: activeTab === 'email' ? 'var(--bg-card)' : 'transparent',
            color: activeTab === 'email' ? 'var(--color-primary)' : 'var(--text-secondary)',
            boxShadow: activeTab === 'email' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
          }}
        >
          <Mail size={16} /> Check Email Content
        </button>
      </div>

      {/* ─────────────────── TAB 1: Check a Web Link (URL) ─────────────────── */}
      {activeTab === 'link' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              Inspect a Suspicious Web Address
            </h2>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Validates URL structure, checks subdomain hierarchy, detects deceptive lookalike brands and Punycode spoofing, and queries verified threat-intelligence blocklists.
            </p>

            <div className="form-group">
              <label htmlFor="url-input" className="form-label">
                Paste the Web Link (URL)
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id="url-input"
                  type="text"
                  className="form-input"
                  placeholder="e.g. https://microsoft.com.auth-verify-session.xyz/login or http://192.168.1.50/login"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCheckUrl()}
                />
                <Button onClick={handleCheckUrl} loading={checkingUrl} disabled={checkingUrl}>
                  <Search size={15} /> Scan Link
                </Button>
              </div>
            </div>

            {/* Quick Example Links */}
            <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Try an example:</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => { setUrlInput('https://microsoft.com.auth-verify-session.xyz/login'); setUrlResult(null); setUrlError(''); }}
              >
                Brand Impersonation (.xyz)
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => { setUrlInput('http://192.168.1.50/login'); setUrlResult(null); setUrlError(''); }}
              >
                Direct IP Host
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => { setUrlInput('http://verify-portal.top/login'); setUrlResult(null); setUrlError(''); }}
              >
                Known Malicious IOC
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => { setUrlInput('https://canvas.university.edu/courses/101'); setUrlResult(null); setUrlError(''); }}
              >
                Official University URL
              </button>
            </div>

            {urlError && (
              <Alert variant="danger" icon={<AlertTriangle size={15} />} style={{ marginTop: '1rem' }}>
                {urlError}
              </Alert>
            )}
          </div>

          {/* URL Scan Result Display */}
          {urlResult && (
            <div className="card" style={{
              borderLeft: urlResult.threat_level === 'critical' || urlResult.threat_level === 'high'
                ? '4px solid var(--color-danger)'
                : urlResult.threat_level === 'medium'
                ? '4px solid var(--color-warning)'
                : '4px solid var(--color-success)'
            }}>
              {/* Header Status */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    background: urlResult.threat_level === 'critical' || urlResult.threat_level === 'high'
                      ? 'rgba(229, 72, 77, 0.15)'
                      : urlResult.threat_level === 'medium'
                      ? 'rgba(245, 166, 35, 0.15)'
                      : 'rgba(48, 164, 108, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: urlResult.threat_level === 'critical' || urlResult.threat_level === 'high'
                      ? 'var(--color-danger)'
                      : urlResult.threat_level === 'medium'
                      ? 'var(--color-warning)'
                      : 'var(--color-success)',
                  }}>
                    {urlResult.threat_level === 'critical' || urlResult.threat_level === 'high' ? (
                      <AlertOctagon size={22} />
                    ) : urlResult.threat_level === 'medium' ? (
                      <AlertTriangle size={22} />
                    ) : (
                      <ShieldCheck size={22} />
                    )}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.0625rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                      {urlResult.threat_level === 'critical' || urlResult.threat_level === 'high'
                        ? 'High-Risk Deceptive Link Detected'
                        : urlResult.threat_level === 'medium'
                        ? 'Suspicious Link Properties Observed'
                        : 'No Common Deceptive Patterns Detected'}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem' }}>
                      <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                        Risk Level:
                      </span>
                      <strong style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        padding: '0.15rem 0.5rem',
                        borderRadius: '4px',
                        background: urlResult.threat_level === 'critical' || urlResult.threat_level === 'high'
                          ? 'rgba(229, 72, 77, 0.15)'
                          : urlResult.threat_level === 'medium'
                          ? 'rgba(245, 166, 35, 0.15)'
                          : 'rgba(48, 164, 108, 0.15)',
                        color: urlResult.threat_level === 'critical' || urlResult.threat_level === 'high'
                          ? 'var(--color-danger)'
                          : urlResult.threat_level === 'medium'
                          ? 'var(--color-warning)'
                          : 'var(--color-success)',
                      }}>
                        {urlResult.threat_level || urlResult.risk_assessment}
                      </strong>
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>
                    Destination Hostname:
                  </span>
                  <code style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {urlResult.hostname || 'Unknown'}
                  </code>
                </div>
              </div>

              {/* Findings & Reasons Table */}
              {urlResult.findings && urlResult.findings.length > 0 && (
                <div style={{ marginBottom: '1.25rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
                    Detected Indicators & Explanations:
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {urlResult.findings.map((f: string, i: number) => {
                      const reason = urlResult.reasons && urlResult.reasons[i] ? urlResult.reasons[i] : null;
                      return (
                        <div key={i} style={{
                          padding: '0.625rem 0.875rem',
                          background: 'var(--bg-base)',
                          border: '1px solid var(--border-default)',
                          borderRadius: 'var(--radius-sm)',
                        }}>
                          <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: reason ? '0.2rem' : 0 }}>
                            • {f}
                          </div>
                          {reason && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', paddingLeft: '0.75rem' }}>
                              ↳ <em>Why this matters:</em> {reason}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Recommended Steps */}
              {urlResult.recommended_steps && urlResult.recommended_steps.length > 0 && (
                <div style={{
                  background: 'rgba(48, 164, 108, 0.08)',
                  border: '1px solid rgba(48, 164, 108, 0.25)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.875rem 1.125rem',
                  marginBottom: '1.25rem',
                }}>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.5rem' }}>
                    <ShieldCheck size={16} /> Recommended Next Steps:
                  </span>
                  <ol style={{ paddingLeft: '1.25rem', margin: 0, fontSize: '0.8125rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', color: 'var(--text-primary)' }}>
                    {urlResult.recommended_steps.map((st: string, idx: number) => (
                      <li key={idx}><strong>{st}</strong></li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Threat Intelligence Source & Timestamp Metadata */}
              <div style={{
                background: 'var(--bg-base)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.75rem 1rem',
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
                marginBottom: '1.25rem',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Database size={14} />
                  <span>
                    <strong>Data Source:</strong> {urlResult.threat_intelligence?.source || 'CyberShield Threat Intelligence Feeds'}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Clock size={14} />
                  <span>
                    <strong>Last Evaluated:</strong> {new Date(urlResult.last_checked || Date.now()).toLocaleTimeString()}
                  </span>
                </div>
                {urlResult.threat_intelligence?.note && (
                  <div style={{ width: '100%', fontSize: '0.6875rem', color: 'var(--text-muted)', fontStyle: 'italic', marginTop: '0.2rem' }}>
                    ℹ️ {urlResult.threat_intelligence.note}
                  </div>
                )}
              </div>

              {/* Action Buttons: Connect to Copilot & Incident Report */}
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <Button size="sm" onClick={() => navigate(`/incidents/report?url=${encodeURIComponent(urlInput)}`)}>
                  <FileText size={14} /> Report This Link to Security Team
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`/copilot?prompt=${encodeURIComponent(`I checked this suspicious link: "${urlInput}". What should I do to ensure my accounts and device are safe?`)}`)}
                >
                  <Bot size={14} /> Ask AI Copilot for Follow-up
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─────────────────── TAB 2: Check SMS or WhatsApp Message ─────────────────── */}
      {activeTab === 'message' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              Inspect an SMS or WhatsApp Message
            </h2>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Detects urgency language, pressure deadlines, OTP/password requests, unverified links, and delivery or payment scams.
            </p>

            <div className="form-group">
              <label htmlFor="sms-sender" className="form-label">
                Sender Phone Number or Name (Optional)
              </label>
              <input
                id="sms-sender"
                type="text"
                className="form-input"
                placeholder="e.g. +1 (800) 555-0199 or 'FedEx Delivery Update'"
                value={messageSenderInput}
                onChange={(e) => setMessageSenderInput(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="sms-content" className="form-label">
                Message Content
              </label>
              <textarea
                id="sms-content"
                className="form-input"
                rows={5}
                placeholder="Paste the SMS or WhatsApp message text here..."
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Try an example:</span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setMessageSenderInput('+1 (800) 555-0128');
                    setMessageInput('Bank Alert: An unauthorized wire transaction of $480.00 was attempted. Reply with your one-time password (OTP) or click http://bank-freeze-portal.top to cancel immediately.');
                    setMessageResult(null);
                    setMessageError('');
                  }}
                >
                  Bank OTP Phishing
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setMessageSenderInput('+44 7700 900077');
                    setMessageInput('Your parcel #GB-92813 cannot be delivered due to missing house number. Please confirm your address and pay $1.50 redelivery fee at https://postal-tracking-portal.com');
                    setMessageResult(null);
                    setMessageError('');
                  }}
                >
                  Package Delivery Scam
                </button>
              </div>

              <Button onClick={handleCheckMessage} loading={checkingMessage} disabled={checkingMessage}>
                <Sparkles size={15} /> Scan Message
              </Button>
            </div>

            {messageError && (
              <Alert variant="danger" icon={<AlertTriangle size={15} />} style={{ marginTop: '1rem' }}>
                {messageError}
              </Alert>
            )}
          </div>

          {/* Message Scan Result Display */}
          {messageResult && (
            <div className="card" style={{
              borderLeft: messageResult.risk_level === 'critical' || messageResult.risk_level === 'high'
                ? '4px solid var(--color-danger)'
                : messageResult.risk_level === 'medium'
                ? '4px solid var(--color-warning)'
                : '4px solid var(--color-success)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    background: messageResult.risk_level === 'critical' || messageResult.risk_level === 'high'
                      ? 'rgba(229, 72, 77, 0.15)'
                      : 'rgba(48, 164, 108, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: messageResult.risk_level === 'critical' || messageResult.risk_level === 'high'
                      ? 'var(--color-danger)'
                      : 'var(--color-success)',
                  }}>
                    {messageResult.risk_level === 'critical' || messageResult.risk_level === 'high' ? (
                      <AlertOctagon size={22} />
                    ) : (
                      <ShieldCheck size={22} />
                    )}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.0625rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                      {messageResult.risk_level === 'critical' || messageResult.risk_level === 'high'
                        ? 'High Threat Level: Deceptive Message Detected'
                        : 'Low Threat Level: No Overt Scam Markers'}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem' }}>
                      <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                        Risk Assessment:
                      </span>
                      <strong style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        padding: '0.15rem 0.5rem',
                        borderRadius: '4px',
                        background: messageResult.risk_level === 'critical' || messageResult.risk_level === 'high'
                          ? 'rgba(229, 72, 77, 0.15)'
                          : 'rgba(48, 164, 108, 0.15)',
                        color: messageResult.risk_level === 'critical' || messageResult.risk_level === 'high'
                          ? 'var(--color-danger)'
                          : 'var(--color-success)',
                      }}>
                        {messageResult.risk_level}
                      </strong>
                    </div>
                  </div>
                </div>

                {messageResult.threats_detected && messageResult.threats_detected.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {messageResult.threats_detected.map((t: string, idx: number) => (
                      <span key={idx} style={{
                        fontSize: '0.6875rem',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        background: 'var(--bg-base)',
                        border: '1px solid var(--border-default)',
                        color: 'var(--color-danger)'
                      }}>
                        {t.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Findings & Reasons */}
              {messageResult.findings && messageResult.findings.length > 0 && (
                <div style={{ marginBottom: '1.25rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
                    Warning Signs & Behavioral Indicators:
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {messageResult.findings.map((f: string, i: number) => {
                      const reason = messageResult.reasons && messageResult.reasons[i] ? messageResult.reasons[i] : null;
                      return (
                        <div key={i} style={{
                          padding: '0.625rem 0.875rem',
                          background: 'var(--bg-base)',
                          border: '1px solid var(--border-default)',
                          borderRadius: 'var(--radius-sm)',
                        }}>
                          <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: reason ? '0.2rem' : 0 }}>
                            • {f}
                          </div>
                          {reason && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', paddingLeft: '0.75rem' }}>
                              ↳ <em>Why this matters:</em> {reason}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Recommended Steps */}
              {messageResult.recommended_steps && messageResult.recommended_steps.length > 0 && (
                <div style={{
                  background: 'rgba(48, 164, 108, 0.08)',
                  border: '1px solid rgba(48, 164, 108, 0.25)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.875rem 1.125rem',
                  marginBottom: '1.25rem',
                }}>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.5rem' }}>
                    <ShieldCheck size={16} /> Recommended Next Steps:
                  </span>
                  <ol style={{ paddingLeft: '1.25rem', margin: 0, fontSize: '0.8125rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', color: 'var(--text-primary)' }}>
                    {messageResult.recommended_steps.map((st: string, idx: number) => (
                      <li key={idx}><strong>{st}</strong></li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Metadata */}
              <div style={{
                background: 'var(--bg-base)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.75rem 1rem',
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
                marginBottom: '1.25rem',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Database size={14} />
                  <span><strong>Engine:</strong> {messageResult.data_source}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Clock size={14} />
                  <span><strong>Analyzed:</strong> {new Date(messageResult.last_checked || Date.now()).toLocaleTimeString()}</span>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <Button size="sm" onClick={() => navigate(`/incidents/report?desc=${encodeURIComponent(messageInput)}`)}>
                  <FileText size={14} /> File an Incident Report
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`/copilot?prompt=${encodeURIComponent(`I received this suspicious message: "${messageInput}". What steps should I take to protect my account?`)}`)}
                >
                  <Bot size={14} /> Discuss in AI Security Assistant
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─────────────────── TAB 3: Check Email Content ─────────────────── */}
      {activeTab === 'email' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              Inspect Suspicious Email Content
            </h2>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Paste an email’s sender, subject line, and body text. The scanner detects sender display spoofing, freemail anomalies, credential harvesting links, and wire scams.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label htmlFor="email-sender" className="form-label">
                  Sender Email Address or Display Name
                </label>
                <input
                  id="email-sender"
                  type="text"
                  className="form-input"
                  placeholder="e.g. IT Support <support-verification@gmail.com>"
                  value={emailSenderInput}
                  onChange={(e) => setEmailSenderInput(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="email-subject" className="form-label">
                  Email Subject Line
                </label>
                <input
                  id="email-subject"
                  type="text"
                  className="form-input"
                  placeholder="e.g. URGENT: MFA Reset Required within 2 hours"
                  value={emailSubjectInput}
                  onChange={(e) => setEmailSubjectInput(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="email-body" className="form-label">
                Email Message Body & Any Embedded Links
              </label>
              <textarea
                id="email-body"
                className="form-input"
                rows={6}
                placeholder="Paste the email message body or header text here..."
                value={emailBodyInput}
                onChange={(e) => setEmailBodyInput(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Try an example:</span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setEmailSenderInput('University IT Support <it-desk994@gmail.com>');
                    setEmailSubjectInput('Account Termination Notice - Immediate Action Required');
                    setEmailBodyInput('Your campus Microsoft 365 credentials are scheduled for deletion due to inactivity. Click http://verify-edu-account.xyz/login within 2 hours to confirm your active status.');
                    setEmailResult(null);
                    setEmailError('');
                  }}
                >
                  MFA Spoofed Email
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setEmailSenderInput('Dean of Computer Science <dean-office@yahoo.com>');
                    setEmailSubjectInput('Quick favor for department faculty');
                    setEmailBodyInput('Are you on campus right now? I need you to purchase 4 Apple gift cards of $100 each for a department conference speaker right away. I will reimburse you this afternoon.');
                    setEmailResult(null);
                    setEmailError('');
                  }}
                >
                  Dean Gift Card Scam
                </button>
              </div>

              <Button onClick={handleCheckEmail} loading={checkingEmail} disabled={checkingEmail}>
                <Sparkles size={15} /> Scan Email Content
              </Button>
            </div>

            {emailError && (
              <Alert variant="danger" icon={<AlertTriangle size={15} />} style={{ marginTop: '1rem' }}>
                {emailError}
              </Alert>
            )}
          </div>

          {/* Email Scan Result Display */}
          {emailResult && (
            <div className="card" style={{
              borderLeft: emailResult.risk_level === 'critical' || emailResult.risk_level === 'high'
                ? '4px solid var(--color-danger)'
                : emailResult.risk_level === 'medium'
                ? '4px solid var(--color-warning)'
                : '4px solid var(--color-success)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    background: emailResult.risk_level === 'critical' || emailResult.risk_level === 'high'
                      ? 'rgba(229, 72, 77, 0.15)'
                      : 'rgba(48, 164, 108, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: emailResult.risk_level === 'critical' || emailResult.risk_level === 'high'
                      ? 'var(--color-danger)'
                      : 'var(--color-success)',
                  }}>
                    {emailResult.risk_level === 'critical' || emailResult.risk_level === 'high' ? (
                      <AlertOctagon size={22} />
                    ) : (
                      <ShieldCheck size={22} />
                    )}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.0625rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                      {emailResult.risk_level === 'critical' || emailResult.risk_level === 'high'
                        ? 'Dangerous Email Phishing / Scam Indicators Detected'
                        : 'Low Threat Level: No Overt Phishing Markers'}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem' }}>
                      <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                        Risk Assessment:
                      </span>
                      <strong style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        padding: '0.15rem 0.5rem',
                        borderRadius: '4px',
                        background: emailResult.risk_level === 'critical' || emailResult.risk_level === 'high'
                          ? 'rgba(229, 72, 77, 0.15)'
                          : 'rgba(48, 164, 108, 0.15)',
                        color: emailResult.risk_level === 'critical' || emailResult.risk_level === 'high'
                          ? 'var(--color-danger)'
                          : 'var(--color-success)',
                      }}>
                        {emailResult.risk_level}
                      </strong>
                    </div>
                  </div>
                </div>

                {emailResult.threats_detected && emailResult.threats_detected.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {emailResult.threats_detected.map((t: string, idx: number) => (
                      <span key={idx} style={{
                        fontSize: '0.6875rem',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        background: 'var(--bg-base)',
                        border: '1px solid var(--border-default)',
                        color: 'var(--color-danger)'
                      }}>
                        {t.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Findings & Reasons */}
              {emailResult.findings && emailResult.findings.length > 0 && (
                <div style={{ marginBottom: '1.25rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
                    Email Warning Signs & Anomaly Details:
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {emailResult.findings.map((f: string, i: number) => {
                      const reason = emailResult.reasons && emailResult.reasons[i] ? emailResult.reasons[i] : null;
                      return (
                        <div key={i} style={{
                          padding: '0.625rem 0.875rem',
                          background: 'var(--bg-base)',
                          border: '1px solid var(--border-default)',
                          borderRadius: 'var(--radius-sm)',
                        }}>
                          <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: reason ? '0.2rem' : 0 }}>
                            • {f}
                          </div>
                          {reason && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', paddingLeft: '0.75rem' }}>
                              ↳ <em>Why this matters:</em> {reason}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Recommended Steps */}
              {emailResult.recommended_steps && emailResult.recommended_steps.length > 0 && (
                <div style={{
                  background: 'rgba(48, 164, 108, 0.08)',
                  border: '1px solid rgba(48, 164, 108, 0.25)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.875rem 1.125rem',
                  marginBottom: '1.25rem',
                }}>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.5rem' }}>
                    <ShieldCheck size={16} /> Recommended Next Steps:
                  </span>
                  <ol style={{ paddingLeft: '1.25rem', margin: 0, fontSize: '0.8125rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', color: 'var(--text-primary)' }}>
                    {emailResult.recommended_steps.map((st: string, idx: number) => (
                      <li key={idx}><strong>{st}</strong></li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Metadata */}
              <div style={{
                background: 'var(--bg-base)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.75rem 1rem',
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
                marginBottom: '1.25rem',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Database size={14} />
                  <span><strong>Inspection:</strong> {emailResult.data_source}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Clock size={14} />
                  <span><strong>Checked At:</strong> {new Date(emailResult.last_checked || Date.now()).toLocaleTimeString()}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <Button size="sm" onClick={() => navigate(`/incidents/report?desc=${encodeURIComponent(`${emailSubjectInput ? `[Subject: ${emailSubjectInput}] ` : ''}${emailBodyInput}`)}`)}>
                  <FileText size={14} /> Report This Email to SOC
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`/copilot?prompt=${encodeURIComponent(`I received a suspicious email claiming to be "${emailSenderInput || 'official'}": "${emailSubjectInput} - ${emailBodyInput}". Is my account safe?`)}`)}
                >
                  <Bot size={14} /> Discuss in AI Security Assistant
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
