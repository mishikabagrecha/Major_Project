import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  Shield,
  Upload,
  X,
  AlertCircle,
  CheckCircle,
  FileText,
  Info,
  ChevronRight,
  ArrowLeft,
  Mail,
  HardDrive,
  Lock,
  Globe,
  KeyRound,
  FileQuestion,
  LucideIcon
} from 'lucide-react';
import { Button, Alert } from '@/components/ui';
import { incidentApi } from '@/services/apiClient';
import { useAuthStore } from '@/store/authStore';
import type { CreateIncidentPayload, IncidentCategory } from '@/types';
import { formatBytes } from '@/lib/utils';

const ALLOWED_TYPES = [
  'image/png', 'image/jpeg', 'image/gif', 'image/webp',
  'application/pdf',
  'text/plain', 'text/csv',
  'message/rfc822',
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

interface CategoryOption {
  value: IncidentCategory;
  label: string;
  desc: string;
  icon: LucideIcon;
}

const CATEGORIES: CategoryOption[] = [
  { value: 'phishing', label: 'Phishing & Impersonation', desc: 'Deceptive emails, fraudulent login portals, spoofed sender domains', icon: Mail },
  { value: 'financial_fraud', label: 'Financial Fraud & Wire Redirection', desc: 'Vendor banking alterations, wire transfers, payroll deposit tampering', icon: Globe },
  { value: 'malware', label: 'Malware & Ransomware', desc: 'Ransom demand notes, encrypted file extensions, suspicious script execution', icon: HardDrive },
  { value: 'unauthorized_access', label: 'Unauthorized Access', desc: 'Impossible travel alert, brute-force logins, compromised SSO sessions', icon: KeyRound },
  { value: 'data_breach', label: 'Data Exposure & Leak', desc: 'Confidential documents, student or financial records inadvertently leaked', icon: Lock },
  { value: 'other', label: 'Other Security Anomaly', desc: 'Unusual security event or unclassified suspicious activity', icon: FileQuestion },
];

interface FormData {
  category: IncidentCategory;
  title: string;
  description: string;
  incidentDate: string;
  suspiciousUrl: string;
  suspiciousSender: string;
  consentGiven: boolean;
}

export default function ReportIncidentPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [files, setFiles] = useState<File[]>([]);
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, watch, trigger, formState: { errors } } = useForm<FormData>({
    defaultValues: {
      category: 'phishing',
      incidentDate: new Date().toISOString().slice(0, 16),
      consentGiven: true
    },
  });

  const category = watch('category');

  function addFiles(incoming: FileList | null) {
    if (!incoming) return;
    const errs: string[] = [];
    const newFiles: File[] = [];

    Array.from(incoming).forEach((f) => {
      if (!ALLOWED_TYPES.includes(f.type)) {
        errs.push(`${f.name}: unsupported file type`);
      } else if (f.size > MAX_FILE_SIZE) {
        errs.push(`${f.name}: exceeds 10 MB limit`);
      } else if (files.length + newFiles.length >= 5) {
        errs.push(`${f.name}: maximum 5 files allowed`);
      } else {
        newFiles.push(f);
      }
    });

    setFileErrors(errs);
    setFiles((prev) => [...prev, ...newFiles]);
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }, [files]);

  async function goNext() {
    const fields: (keyof FormData)[] = step === 1 ? ['category'] : ['title', 'description'];
    const valid = await trigger(fields);
    if (valid) setStep((s) => s + 1);
  }

  async function onSubmit(data: FormData) {
    if (!data.consentGiven) {
      setApiError('You must acknowledge the verification and security notice.');
      return;
    }
    setSubmitting(true);
    setApiError('');

    const payload: CreateIncidentPayload = {
      title: data.title,
      description: data.description,
      category: data.category,
      incidentDate: data.incidentDate || undefined,
      suspiciousUrl: data.suspiciousUrl || undefined,
      suspiciousSender: data.suspiciousSender || undefined,
      evidenceFiles: files,
      consentGiven: data.consentGiven,
    };

    const result = await incidentApi.create(payload, user!.id);
    setSubmitting(false);

    if (result.ok && result.data) {
      navigate(`/incidents/${result.data.id}?submitted=true`);
    } else {
      setApiError(result.error?.message ?? 'Incident submission failed. Please try again.');
    }
  }

  const steps = [
    { num: 1, label: 'Classification' },
    { num: 2, label: 'Incident Details' },
    { num: 3, label: 'Evidence Files' },
    { num: 4, label: 'Review & Submit' },
  ];

  return (
    <div style={{ maxWidth: '820px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          Report Security Incident
        </h1>
        <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '0.125rem' }}>
          Submit observed cyber threats for triage, lexical analysis, and recommended response steps.
        </p>
      </div>

      {/* Structured Step Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.75rem 1.25rem',
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)'
      }}>
        {steps.map((s, idx) => (
          <div key={s.num} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.75rem',
              fontWeight: 600,
              background: step > s.num ? 'var(--color-success)' : step === s.num ? 'var(--color-accent)' : 'var(--bg-hover)',
              color: step >= s.num ? '#FFFFFF' : 'var(--text-muted)'
            }}>
              {step > s.num ? '✓' : s.num}
            </span>
            <span style={{
              fontSize: '0.8125rem',
              fontWeight: step === s.num ? 600 : 500,
              color: step === s.num ? 'var(--text-primary)' : 'var(--text-muted)'
            }}>
              {s.label}
            </span>
            {idx < steps.length - 1 && (
              <span style={{ color: 'var(--border-strong)', margin: '0 0.5rem', fontSize: '0.75rem' }}>›</span>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="card">
          {/* ─── Step 1: Category ─── */}
          {step === 1 && (
            <div>
              <div style={{ marginBottom: '1.25rem' }}>
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Select Primary Threat Category
                </h2>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '0.125rem' }}>
                  Select the closest matching classification to initialize appropriate response playbooks.
                </p>
              </div>

              {errors.category && (
                <Alert variant="danger" icon={<AlertCircle size={14} />} style={{ marginBottom: '1rem' }}>
                  Please select an incident category.
                </Alert>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.75rem' }}>
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = category === cat.value;
                  return (
                    <label
                      key={cat.value}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        padding: '1rem',
                        borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer',
                        border: `1px solid ${isSelected ? 'var(--color-accent)' : 'var(--border-default)'}`,
                        background: isSelected ? 'var(--color-accent-subtle)' : 'var(--bg-surface)',
                        transition: 'all var(--transition-fast)',
                      }}
                    >
                      <input
                        type="radio"
                        value={cat.value}
                        {...register('category', { required: true })}
                        style={{ display: 'none' }}
                      />
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                        <div style={{
                          width: 28,
                          height: 28,
                          borderRadius: 'var(--radius-xs)',
                          background: isSelected ? 'var(--color-accent)' : 'var(--bg-hover)',
                          color: isSelected ? '#FFFFFF' : 'var(--text-secondary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <Icon size={14} />
                        </div>
                        {isSelected && (
                          <span style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--color-accent)' }}>Selected</span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.875rem', fontWeight: 600, color: isSelected ? 'var(--color-accent)' : 'var(--text-primary)' }}>
                        {cat.label}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', lineHeight: 1.4 }}>
                        {cat.desc}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* ─── Step 2: Details ─── */}
          {step === 2 && (
            <div>
              <div style={{ marginBottom: '1.25rem' }}>
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Incident Description & Indicators
                </h2>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '0.125rem' }}>
                  Provide specific text, observed URLs, email addresses, or system names. The ML Copilot parses these for genuine evidence indicators.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <label htmlFor="incident-title" className="form-label">
                    Incident Title <span style={{ color: 'var(--color-critical)' }}>*</span>
                  </label>
                  <input
                    id="incident-title"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Lookalike campus portal link in urgent MFA reset email"
                    {...register('title', {
                      required: 'Title is required',
                      minLength: { value: 8, message: 'Please provide a more descriptive title (8+ characters)' },
                    })}
                  />
                  {errors.title && <span className="form-error">{errors.title.message}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="incident-description" className="form-label">
                    Detailed Account / Observed Text <span style={{ color: 'var(--color-critical)' }}>*</span>
                  </label>
                  <textarea
                    id="incident-description"
                    className="form-textarea"
                    placeholder="Describe exactly what happened, copy suspicious messages or error dialogs, mention affected computers or systems…"
                    rows={5}
                    {...register('description', {
                      required: 'Description is required',
                      minLength: { value: 20, message: 'Please provide at least 20 characters for meaningful analysis' },
                    })}
                  />
                  {errors.description && <span className="form-error">{errors.description.message}</span>}
                  <span className="form-hint">Do not enter personal passwords or secret tokens.</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                  <div className="form-group">
                    <label htmlFor="suspicious-url" className="form-label">Suspicious Link / URL (if any)</label>
                    <input
                      id="suspicious-url"
                      type="text"
                      className="form-input"
                      placeholder="https://verify-login.xyz/portal"
                      {...register('suspiciousUrl')}
                    />
                    <span className="form-hint">Lexically analyzed in isolation; never visited by server.</span>
                  </div>

                  <div className="form-group">
                    <label htmlFor="suspicious-sender" className="form-label">Suspicious Sender Email or Contact</label>
                    <input
                      id="suspicious-sender"
                      type="text"
                      className="form-input"
                      placeholder="e.g. security@portal-update.top"
                      {...register('suspiciousSender')}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── Step 3: Evidence Files ─── */}
          {step === 3 && (
            <div>
              <div style={{ marginBottom: '1.25rem' }}>
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Attach Evidence Artifacts (Optional)
                </h2>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '0.125rem' }}>
                  Upload email exports (.eml), screenshot captures (.png, .jpg), or log files (.txt).
                </p>
              </div>

              {/* Drag and Drop Box */}
              <div
                style={{
                  border: `1.5px dashed ${dragging ? 'var(--color-accent)' : 'var(--border-strong)'}`,
                  background: dragging ? 'var(--color-accent-subtle)' : 'var(--bg-hover)',
                  borderRadius: 'var(--radius-md)',
                  padding: '2.5rem 1.5rem',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)',
                }}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={24} style={{ color: 'var(--color-accent)', margin: '0 auto 0.5rem' }} />
                <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                  Click to select files or drop them here
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Supports PNG, JPG, PDF, TXT, CSV, EML · Up to 5 files · 10 MB per file
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".png,.jpg,.jpeg,.gif,.webp,.pdf,.txt,.csv,.eml"
                  style={{ display: 'none' }}
                  onChange={(e) => addFiles(e.target.files)}
                />
              </div>

              {fileErrors.length > 0 && (
                <div style={{ marginTop: '0.75rem' }}>
                  {fileErrors.map((err, i) => (
                    <Alert key={i} variant="danger" icon={<AlertCircle size={14} />}>{err}</Alert>
                  ))}
                </div>
              )}

              {files.length > 0 && (
                <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Attached files:</span>
                  {files.map((f, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.5rem 0.75rem',
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.8125rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                        <FileText size={14} style={{ color: 'var(--color-accent)', flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>({formatBytes(f.size)})</span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label="Remove file"
                        style={{ padding: '0.25rem' }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── Step 4: Review & Submit ─── */}
          {step === 4 && (
            <div>
              <div style={{ marginBottom: '1.25rem' }}>
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Confirm Incident Submission
                </h2>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '0.125rem' }}>
                  Please review summary details before dispatching to the triage pipeline.
                </p>
              </div>

              <div style={{
                background: 'var(--bg-hover)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                padding: '1.25rem',
                marginBottom: '1.25rem',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1rem',
              }}>
                <div>
                  <div style={{ fontSize: '0.6875rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Category</div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                    {CATEGORIES.find((c) => c.value === watch('category'))?.label ?? 'General'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.6875rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Title</div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                    {watch('title') || '—'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.6875rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Suspicious URL</div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', marginTop: '0.2rem', fontFamily: 'var(--font-mono)' }}>
                    {watch('suspiciousUrl') || 'None provided'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.6875rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Evidence Files</div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                    {files.length > 0 ? `${files.length} attached file(s)` : 'None'}
                  </div>
                </div>
              </div>

              {/* Consent acknowledgment */}
              <label style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.75rem',
                padding: '0.875rem',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
              }}>
                <input
                  type="checkbox"
                  {...register('consentGiven', { required: true })}
                  style={{ marginTop: 2 }}
                  id="consent-checkbox"
                />
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  I confirm this report represents an observed cyber incident and contains no plaintext secret keys or passwords.
                  Data submitted will be analyzed by the automated triage copilot and SOC analysts.
                </span>
              </label>

              {apiError && (
                <Alert variant="danger" icon={<AlertCircle size={14} />} style={{ marginTop: '1rem' }}>
                  {apiError}
                </Alert>
              )}
            </div>
          )}

          {/* Action buttons */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '1.5rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-subtle)',
          }}>
            <div>
              {step > 1 ? (
                <Button variant="secondary" size="sm" type="button" onClick={() => setStep((s) => s - 1)}>
                  <ArrowLeft size={14} /> Back
                </Button>
              ) : (
                <Button variant="ghost" size="sm" type="button" onClick={() => navigate('/incidents')}>
                  Cancel
                </Button>
              )}
            </div>

            <div>
              {step < 4 ? (
                <Button type="button" size="sm" onClick={goNext} id={`report-step-${step}-next`}>
                  Next Step <ChevronRight size={14} />
                </Button>
              ) : (
                <Button type="submit" size="sm" loading={submitting} disabled={submitting} id="report-submit-btn">
                  <Shield size={14} /> {submitting ? 'Submitting Case…' : 'Submit Incident Report'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
