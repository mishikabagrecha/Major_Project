import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  Shield,
  Upload,
  X,
  AlertCircle,
  CheckCircle,
  Info,
  ChevronRight,
  ArrowLeft,
  Mail,
  Link2,
  KeyRound,
  Lock,
  CreditCard,
  Laptop,
  UserX,
  HelpCircle,
  ShieldAlert,
  FileCheck2,
  FileText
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

interface SimpleOption {
  id: string;
  category: IncidentCategory;
  label: string;
  example: string;
  icon: any;
}

const WHAT_HAPPENED_OPTIONS: SimpleOption[] = [
  {
    id: 'suspicious_message',
    category: 'phishing',
    label: 'I received a suspicious message',
    example: 'A strange SMS, email, or chat asking for urgent action or verification',
    icon: Mail,
  },
  {
    id: 'clicked_link',
    category: 'phishing',
    label: 'I clicked a suspicious link',
    example: 'Clicked a web link from an unexpected message or fake login page',
    icon: Link2,
  },
  {
    id: 'account_hacked',
    category: 'unauthorized_access',
    label: 'My account was hacked',
    example: 'Locked out of email, password changed, or strange messages sent from your account',
    icon: Lock,
  },
  {
    id: 'shared_otp',
    category: 'social_engineering',
    label: 'I shared an OTP or password',
    example: 'Gave a verification code, PIN, or password to someone on call or text',
    icon: KeyRound,
  },
  {
    id: 'unknown_transaction',
    category: 'financial_fraud',
    label: 'I noticed an unknown transaction',
    example: 'Money deducted, fake invoice, unauthorized purchase or payment request',
    icon: CreditCard,
  },
  {
    id: 'device_suspicious',
    category: 'malware',
    label: 'My device is behaving suspiciously',
    example: 'Strange pop-ups, slow computer, unknown apps installed, or files locked',
    icon: Laptop,
  },
  {
    id: 'unauthorized_access',
    category: 'unauthorized_access',
    label: 'I noticed unauthorized access',
    example: 'Security alert showing someone logged in from another city or device',
    icon: UserX,
  },
  {
    id: 'something_else',
    category: 'other',
    label: 'Something else',
    example: 'Any other unusual security situation or strange behavior',
    icon: HelpCircle,
  },
];

interface FormValues {
  optionId: string;
  category: IncidentCategory;
  title: string;
  description: string;
  suspiciousUrl: string;
  suspiciousSender: string;
  incidentDate: string;
  consentGiven: boolean;
}

export default function ReportIncidentPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(1);
  const [files, setFiles] = useState<File[]>([]);
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initialUrl = searchParams.get('url') || '';
  const initialDesc = searchParams.get('desc') || '';

  const { register, handleSubmit, watch, setValue, trigger, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      optionId: initialUrl ? 'clicked_link' : initialDesc ? 'suspicious_message' : 'suspicious_message',
      category: 'phishing',
      title: initialUrl ? 'Suspicious link detected' : '',
      description: initialDesc || '',
      suspiciousUrl: initialUrl,
      suspiciousSender: '',
      incidentDate: new Date().toISOString().slice(0, 16),
      consentGiven: true,
    },
  });

  const selectedOptionId = watch('optionId');
  const selectedOption = WHAT_HAPPENED_OPTIONS.find((o) => o.id === selectedOptionId) || WHAT_HAPPENED_OPTIONS[0];

  useEffect(() => {
    if (selectedOption) {
      setValue('category', selectedOption.category);
    }
  }, [selectedOptionId, setValue]);

  function selectWhatHappened(opt: SimpleOption) {
    setValue('optionId', opt.id);
    setValue('category', opt.category);
    if (!watch('title')) {
      setValue('title', opt.label);
    }
    setStep(2);
  }

  function addFiles(incoming: FileList | null) {
    if (!incoming) return;
    const errs: string[] = [];
    const newFiles: File[] = [];

    Array.from(incoming).forEach((f) => {
      if (!ALLOWED_TYPES.includes(f.type)) {
        errs.push(`${f.name}: file type not supported. Please use image or PDF.`);
      } else if (f.size > MAX_FILE_SIZE) {
        errs.push(`${f.name}: exceeds 10 MB limit.`);
      } else if (files.length + newFiles.length >= 5) {
        errs.push('Maximum 5 files allowed.');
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

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function goNext() {
    if (step === 1) {
      setStep(2);
      return;
    }
    if (step === 2) {
      const valid = await trigger(['title', 'description']);
      if (valid) setStep(3);
      return;
    }
    if (step === 3) {
      setStep(4);
      return;
    }
  }

  async function onSubmit(data: FormValues) {
    if (!data.consentGiven) {
      setApiError('Please confirm the checkbox to submit your report.');
      return;
    }

    setSubmitting(true);
    setApiError('');

    const payload: CreateIncidentPayload = {
      title: data.title.trim(),
      description: data.description.trim(),
      category: data.category,
      incidentDate: data.incidentDate || undefined,
      suspiciousUrl: data.suspiciousUrl?.trim() || undefined,
      suspiciousSender: data.suspiciousSender?.trim() || undefined,
      evidenceFiles: files,
      consentGiven: data.consentGiven,
    };

    const result = await incidentApi.create(payload, user?.id || '');
    setSubmitting(false);

    if (result.ok && result.data) {
      navigate(`/incidents/${result.data.id}?submitted=true`);
    } else {
      setApiError(result.error?.message || 'Your report could not be submitted. Please try again.');
    }
  }

  const STEPS = [
    { num: 1, label: 'What happened?' },
    { num: 2, label: 'Tell us the details' },
    { num: 3, label: 'Add evidence' },
    { num: 4, label: 'Review & submit' },
  ];

  return (
    <div style={{ maxWidth: '820px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          Report a Security Problem
        </h1>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
          Follow these quick steps to alert our security team. We will immediately assess the risk and give you clear advice on what to do next.
        </p>
      </div>

      {/* Progress Stepper */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.75rem 1.25rem',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)',
        flexWrap: 'wrap',
        gap: '0.75rem',
      }}>
        {STEPS.map((s, idx) => (
          <div key={s.num} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{
              width: 24,
              height: 24,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.75rem',
              fontWeight: 600,
              background: step > s.num ? 'var(--color-success)' : step === s.num ? 'var(--color-primary)' : 'var(--bg-base)',
              color: step >= s.num ? '#FFFFFF' : 'var(--text-muted)',
              border: step < s.num ? '1px solid var(--border-default)' : 'none',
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
            {idx < STEPS.length - 1 && (
              <span style={{ color: 'var(--border-default)', margin: '0 0.25rem', fontSize: '0.75rem' }}>›</span>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {/* ─── STEP 1: What happened? ─── */}
        {step === 1 && (
          <div className="card">
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              Step 1: What happened?
            </h2>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Choose the situation that best matches what you are experiencing.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.875rem' }}>
              {WHAT_HAPPENED_OPTIONS.map((opt) => {
                const isSelected = selectedOptionId === opt.id;
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => selectWhatHappened(opt)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      padding: '1rem',
                      borderRadius: 'var(--radius-md)',
                      border: isSelected ? '2px solid var(--color-primary)' : '1px solid var(--border-default)',
                      background: isSelected ? 'var(--bg-surface)' : 'var(--bg-card)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{
                      width: 36,
                      height: 36,
                      borderRadius: 'var(--radius-sm)',
                      background: isSelected ? 'var(--color-primary)' : 'var(--bg-base)',
                      color: isSelected ? '#FFFFFF' : 'var(--color-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '0.75rem',
                    }}>
                      <Icon size={18} />
                    </div>
                    <span style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                      {opt.label}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                      {opt.example}
                    </span>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
              <Button type="button" onClick={goNext}>
                Continue to Details <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}

        {/* ─── STEP 2: Tell us what happened ─── */}
        {step === 2 && (
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--color-primary)', background: 'rgba(59, 130, 246, 0.1)', padding: '0.2rem 0.5rem', borderRadius: 'var(--radius-sm)' }}>
                {selectedOption.label}
              </span>
            </div>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              Step 2: Tell us what happened
            </h2>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Use your own words. The more clear you are, the faster we can protect you and others.
            </p>

            {/* Critical Safety Notice */}
            <div style={{
              background: 'rgba(245, 166, 35, 0.1)',
              border: '1px solid rgba(245, 166, 35, 0.3)',
              borderRadius: 'var(--radius-md)',
              padding: '0.875rem 1rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.75rem',
              marginBottom: '1.25rem',
            }}>
              <ShieldAlert size={18} style={{ color: 'var(--color-warning)', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', display: 'block', marginBottom: '0.125rem' }}>
                  Safety Rule: Never enter your real passwords or OTPs
                </strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  CyberShield will never ask you for your private passwords, PINs, or bank card credentials. Do not write them in this form.
                </span>
              </div>
            </div>

            {/* Title field */}
            <div className="form-group">
              <label htmlFor="inc-title" className="form-label">
                Give your report a short title <span style={{ color: 'var(--color-danger)' }}>*</span>
              </label>
              <input
                id="inc-title"
                type="text"
                className="form-input"
                placeholder="e.g. Received fake package delivery SMS with link"
                {...register('title', {
                  required: 'Please provide a short title for this report',
                  minLength: { value: 5, message: 'Please write at least 5 characters' },
                })}
              />
              {errors.title && <span className="form-error">{errors.title.message}</span>}
            </div>

            {/* Description field */}
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor="inc-desc" className="form-label">
                  What happened? Describe the situation <span style={{ color: 'var(--color-danger)' }}>*</span>
                </label>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Simple examples below</span>
              </div>
              <textarea
                id="inc-desc"
                className="form-input"
                rows={5}
                placeholder="Example: I received an email claiming to be IT Support asking me to verify my university account. I clicked the link and it asked for my password. I closed the tab and didn't type anything."
                {...register('description', {
                  required: 'Please describe what happened',
                  minLength: { value: 15, message: 'Please write a few more details (at least 15 characters)' },
                })}
              />
              {errors.description && <span className="form-error">{errors.description.message}</span>}
            </div>

            {/* Optional URL or Sender */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label htmlFor="inc-sender" className="form-label">
                  Sender Email or Phone Number (Optional)
                </label>
                <input
                  id="inc-sender"
                  type="text"
                  className="form-input"
                  placeholder="e.g. +1 (555) 019-2831 or support@univ-alert.xyz"
                  {...register('suspiciousSender')}
                />
              </div>

              <div className="form-group">
                <label htmlFor="inc-url" className="form-label">
                  Suspicious Website Link (Optional)
                </label>
                <input
                  id="inc-url"
                  type="text"
                  className="form-input"
                  placeholder="e.g. https://login-portal.univ-verify.xyz"
                  {...register('suspiciousUrl')}
                />
              </div>
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
              <Button type="button" variant="secondary" onClick={() => setStep(1)}>
                <ArrowLeft size={14} /> Back
              </Button>
              <Button type="button" onClick={goNext}>
                Continue to Evidence <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}

        {/* ─── STEP 3: Add evidence ─── */}
        {step === 3 && (
          <div className="card">
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              Step 3: Add evidence (Optional)
            </h2>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Adding screenshots of the message, email header, or strange popup helps our security team investigate much faster.
            </p>

            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: dragging ? '2px dashed var(--color-primary)' : '2px dashed var(--border-default)',
                borderRadius: 'var(--radius-md)',
                padding: '2.5rem 1.5rem',
                textAlign: 'center',
                background: dragging ? 'var(--bg-surface)' : 'var(--bg-base)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.pdf,.txt"
                onChange={(e) => addFiles(e.target.files)}
                style={{ display: 'none' }}
              />
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem', color: 'var(--color-primary)' }}>
                <Upload size={20} />
              </div>
              <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                Click to browse or drop screenshots here
              </p>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Supports PNG, JPG, PDF up to 10 MB each (Max 5 files)
              </p>
            </div>

            {/* File Errors */}
            {fileErrors.length > 0 && (
              <div style={{ marginTop: '0.75rem' }}>
                {fileErrors.map((err, i) => (
                  <p key={i} style={{ color: 'var(--color-danger)', fontSize: '0.75rem' }}>{err}</p>
                ))}
              </div>
            )}

            {/* Attached Files List */}
            {files.length > 0 && (
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Attached Files ({files.length}):
                </span>
                {files.map((file, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.5rem 0.75rem',
                      background: 'var(--bg-base)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-default)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <FileText size={16} style={{ color: 'var(--color-primary)' }} />
                      <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                        {file.name}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        ({formatBytes(file.size)})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Action buttons */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
              <Button type="button" variant="secondary" onClick={() => setStep(2)}>
                <ArrowLeft size={14} /> Back
              </Button>
              <Button type="button" onClick={goNext}>
                Review & Confirm <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}

        {/* ─── STEP 4: Review and submit ─── */}
        {step === 4 && (
          <div className="card">
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              Step 4: Review and submit your report
            </h2>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Please review the summary before sending. You will receive immediate step-by-step guidance right after submission.
            </p>

            {/* Summary Cards */}
            <div style={{ background: 'var(--bg-base)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div>
                <span style={{ fontSize: '0.6875rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
                  What Happened:
                </span>
                <p style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0.125rem 0 0' }}>
                  {selectedOption.label}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.6875rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Report Title:
                </span>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-primary)', margin: '0.125rem 0 0' }}>
                  {watch('title')}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.6875rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Description:
                </span>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: '0.125rem 0 0', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                  {watch('description')}
                </p>
              </div>

              {(watch('suspiciousUrl') || watch('suspiciousSender')) && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                  {watch('suspiciousSender') && (
                    <div>
                      <span style={{ fontSize: '0.6875rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>Sender:</span>
                      <p style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', margin: '0.125rem 0 0' }}>{watch('suspiciousSender')}</p>
                    </div>
                  )}
                  {watch('suspiciousUrl') && (
                    <div>
                      <span style={{ fontSize: '0.6875rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>Link / URL:</span>
                      <p style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', margin: '0.125rem 0 0' }}>{watch('suspiciousUrl')}</p>
                    </div>
                  )}
                </div>
              )}

              <div>
                <span style={{ fontSize: '0.6875rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>Evidence Files:</span>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: '0.125rem 0 0' }}>
                  {files.length > 0 ? `${files.length} file(s) attached` : 'No files attached'}
                </p>
              </div>
            </div>

            {/* What happens next explanation */}
            <div style={{
              background: 'rgba(59, 130, 246, 0.08)',
              border: '1px solid rgba(59, 130, 246, 0.25)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem',
              marginBottom: '1.25rem',
            }}>
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-primary)', display: 'block', marginBottom: '0.375rem' }}>
                What happens after you submit?
              </span>
              <ul style={{ paddingLeft: '1.25rem', fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <li>Our automated assistant will analyze the report and give you instant safety steps.</li>
                <li>The report is safely stored and queued for review by the campus security team.</li>
                <li>You can track the progress of this report anytime under "My Reports".</li>
              </ul>
            </div>

            {/* Consent confirmation */}
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem', cursor: 'pointer', marginBottom: '1.25rem' }}>
              <input
                type="checkbox"
                {...register('consentGiven')}
                style={{ marginTop: '2px' }}
              />
              <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                I confirm that the information provided is accurate to the best of my knowledge and can be used by the security team to investigate this issue.
              </span>
            </label>

            {apiError && (
              <Alert variant="danger" icon={<AlertCircle size={15} />} style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '1rem', flexWrap: 'wrap' }}>
                  <span>{apiError}</span>
                  {(apiError.toLowerCase().includes('session') || apiError.toLowerCase().includes('token') || apiError.toLowerCase().includes('auth')) && (
                    <Button size="sm" variant="secondary" onClick={() => navigate('/login')}>
                      Sign In Again
                    </Button>
                  )}
                </div>
              </Alert>
            )}

            {/* Action buttons */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
              <Button type="button" variant="secondary" onClick={() => setStep(3)}>
                <ArrowLeft size={14} /> Back
              </Button>
              <Button type="submit" loading={submitting} disabled={submitting}>
                <FileCheck2 size={15} /> {submitting ? 'Submitting Report…' : 'Submit Security Report'}
              </Button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
