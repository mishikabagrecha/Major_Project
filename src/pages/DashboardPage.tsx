import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  AlertTriangle,
  CheckCircle2,
  Flame,
  Plus,
  ArrowRight,
  Clock,
  Shield,
  Search,
  Bot,
  Lightbulb,
  ArrowUpRight,
  Inbox,
  UserCheck,
  Smartphone,
  Key,
  Wifi,
  ExternalLink,
  ChevronRight,
  Activity
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import {
  Button,
  LoadingScreen,
  SectionHeader,
  CategoryBadge,
  SeverityBadge,
  StatusBadge,
  EmptyState
} from '@/components/ui';
import { dashboardApi } from '@/services/apiClient';
import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { timeAgo, categoryLabel, severityLabel } from '@/lib/utils';
import type { DashboardSummary, Incident } from '@/types';

const CATEGORY_COLORS: Record<string, string> = {
  phishing: '#3B82F6',
  malware: '#E5484D',
  ransomware: '#D9383A',
  data_breach: '#F5A623',
  social_engineering: '#8B5CF6',
  unauthorized_access: '#F76808',
  ddos: '#0284C7',
  insider_threat: '#EC4899',
  financial_fraud: '#F76808',
  other: '#687385',
};

const SEVERITY_BAR_COLORS: Record<string, string> = {
  critical: '#E5484D',
  high: '#F76808',
  medium: '#F5A623',
  low: '#30A46C',
};

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();
  const { theme } = useThemeStore();
  const navigate = useNavigate();

  useEffect(() => {
    dashboardApi.getSummary(user?.id, user?.role).then((res) => {
      if (res.ok && res.data) setSummary(res.data);
      setLoading(false);
    });
  }, [user]);

  if (loading) return <LoadingScreen text="Loading your security dashboard…" />;

  const isAnalyst = user?.role === 'analyst' || user?.role === 'admin';
  const isLight = theme === 'light';
  const gridStroke = isLight ? '#E5E7EB' : '#222935';
  const tickFill = isLight ? '#6B7280' : '#8C97A7';
  const tooltipBg = isLight ? '#FFFFFF' : '#1D232C';
  const tooltipBorder = isLight ? '#E5E7EB' : '#3E4756';

  // Real unresolved reports for current user (status not resolved or closed)
  const unresolvedReports = (summary?.recentIncidents ?? []).filter(
    (inc) => inc.status !== 'resolved' && inc.status !== 'closed'
  );

  // Category chart data from real database
  const catData = (summary?.categoryDistribution ?? []).map((d) => ({
    name: categoryLabel(d.category),
    value: d.count,
    color: CATEGORY_COLORS[d.category] ?? '#687385',
  }));

  // Status chart data from real database
  const statusData = (summary?.statusBreakdown ?? []).map((d) => ({
    name: d.status.replace(/_/g, ' '),
    count: d.count,
    color: '#3B82F6',
  }));

  // Severity breakdown data from real database
  const sevData = (summary?.severityDistribution ?? []).map((s) => ({
    name: severityLabel(s.severity as any),
    count: s.count,
    color: SEVERITY_BAR_COLORS[s.severity] ?? '#687385',
  }));

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: Ordinary User Workspace
  // ─────────────────────────────────────────────────────────────────────────────
  if (!isAnalyst) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
        {/* Welcoming User Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            paddingBottom: '0.5rem',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div>
            <h1
              style={{
                fontSize: '1.625rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
                letterSpacing: '-0.025em',
                display: 'flex',
                alignItems: 'center',
                gap: '0.625rem',
              }}
            >
              <span>Welcome back, {user?.name?.split(' ')[0] || 'Friend'}!</span>
              <span style={{ fontSize: '1.25rem' }}>👋</span>
            </h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Your personal safety center. Check suspicious items, get guidance, and keep your accounts secure.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {unresolvedReports.length > 0 ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.375rem 0.75rem',
                  borderRadius: 'var(--radius-full)',
                  background: 'rgba(245, 166, 35, 0.12)',
                  border: '1px solid rgba(245, 166, 35, 0.3)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: 'var(--color-medium-text)',
                }}
              >
                <AlertTriangle size={14} style={{ color: 'var(--color-medium)' }} />
                <span>{unresolvedReports.length} Active {unresolvedReports.length === 1 ? 'Report' : 'Reports'} Under Review</span>
              </div>
            ) : (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.375rem 0.75rem',
                  borderRadius: 'var(--radius-full)',
                  background: 'rgba(48, 164, 108, 0.12)',
                  border: '1px solid rgba(48, 164, 108, 0.3)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: 'var(--color-success-text)',
                }}
              >
                <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                <span>All Clear — No Open Issues</span>
              </div>
            )}
          </div>
        </div>

        {/* 4 Main Action Cards */}
        <div>
          <div style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              What would you like to do?
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1rem',
            }}
          >
            {/* Action 1: Check Suspicious Link or Message */}
            <div
              onClick={() => navigate('/check')}
              className="card"
              style={{
                padding: '1.25rem',
                cursor: 'pointer',
                transition: 'transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-card)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.borderColor = 'var(--color-primary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.borderColor = 'var(--border-default)';
              }}
            >
              <div>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(59, 130, 246, 0.12)',
                    color: 'var(--color-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  <Search size={22} />
                </div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.375rem' }}>
                  Check a Link or Message
                </h3>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Inspect suspicious links, SMS, WhatsApp, or emails safely before you click or reply.
                </p>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  marginTop: '1.25rem',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: 'var(--color-primary)',
                }}
              >
                <span>Scan Now</span>
                <ArrowRight size={14} />
              </div>
            </div>

            {/* Action 2: Ask the AI Security Assistant */}
            <div
              onClick={() => navigate('/copilot')}
              className="card"
              style={{
                padding: '1.25rem',
                cursor: 'pointer',
                transition: 'transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-card)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.borderColor = 'var(--color-accent)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.borderColor = 'var(--border-default)';
              }}
            >
              <div>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(139, 92, 246, 0.12)',
                    color: 'var(--color-accent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  <Bot size={22} />
                </div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.375rem' }}>
                  Ask AI Security Assistant
                </h3>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Get step-by-step guidance on account alerts, strange pop-ups, or potential identity theft.
                </p>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  marginTop: '1.25rem',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: 'var(--color-accent)',
                }}
              >
                <span>Ask Copilot</span>
                <ArrowRight size={14} />
              </div>
            </div>

            {/* Action 3: Report a Security Problem */}
            <div
              onClick={() => navigate('/incidents/report')}
              className="card"
              style={{
                padding: '1.25rem',
                cursor: 'pointer',
                transition: 'transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-card)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.borderColor = 'var(--color-warning)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.borderColor = 'var(--border-default)';
              }}
            >
              <div>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(245, 166, 35, 0.12)',
                    color: 'var(--color-warning)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  <AlertTriangle size={22} />
                </div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.375rem' }}>
                  Report a Security Problem
                </h3>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Notify the university security team immediately if your password was stolen or account was breached.
                </p>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  marginTop: '1.25rem',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: 'var(--color-warning)',
                }}
              >
                <span>Report Incident</span>
                <ArrowRight size={14} />
              </div>
            </div>

            {/* Action 4: Improve My Digital Safety */}
            <div
              onClick={() => navigate('/tips')}
              className="card"
              style={{
                padding: '1.25rem',
                cursor: 'pointer',
                transition: 'transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-card)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.borderColor = 'var(--color-success)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.borderColor = 'var(--border-default)';
              }}
            >
              <div>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(48, 164, 108, 0.12)',
                    color: 'var(--color-success)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem',
                  }}
                >
                  <Shield size={22} />
                </div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.375rem' }}>
                  Improve My Digital Safety
                </h3>
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Simple, non-technical daily habits to secure your phone, passwords, and public Wi-Fi connections.
                </p>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  marginTop: '1.25rem',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: 'var(--color-success)',
                }}
              >
                <span>Browse Tips</span>
                <ArrowRight size={14} />
              </div>
            </div>
          </div>
        </div>

        {/* Section 1: Real Unresolved Reports */}
        <div className="card">
          <SectionHeader
            title="Your Active & Unresolved Reports"
            subtitle="Real-time status of security issues you've reported that are being addressed"
            action={
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => navigate('/incidents')}
                style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
              >
                <span>View all my reports</span>
                <ArrowUpRight size={13} />
              </button>
            }
          />

          {unresolvedReports.length === 0 ? (
            <div
              style={{
                padding: '2.5rem 1.5rem',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: '50%',
                  background: 'rgba(48, 164, 108, 0.12)',
                  color: 'var(--color-success)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                }}
              >
                <CheckCircle2 size={26} />
              </div>
              <h4 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.375rem' }}>
                No Unresolved Reports
              </h4>
              <p
                style={{
                  fontSize: '0.8125rem',
                  color: 'var(--text-secondary)',
                  maxWidth: '460px',
                  lineHeight: 1.5,
                  marginBottom: '1.25rem',
                }}
              >
                You don't have any pending security incidents. If you receive a questionable email or urgent SMS, test it with our link scanner or file a report.
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <Button variant="secondary" size="sm" onClick={() => navigate('/check')}>
                  Test a Suspicious Message
                </Button>
                <Button size="sm" onClick={() => navigate('/incidents/report')}>
                  Report a Problem
                </Button>
              </div>
            </div>
          ) : (
            <div className="table-container" style={{ border: 'none' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Report Ref</th>
                    <th>What Happened</th>
                    <th>Category</th>
                    <th>Urgency</th>
                    <th>Current Status</th>
                    <th>Last Update</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {unresolvedReports.map((inc) => (
                    <tr
                      key={inc.id}
                      onClick={() => navigate(`/incidents/${inc.id}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {inc.reportNumber}
                      </td>
                      <td style={{ fontWeight: 500, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {inc.title}
                      </td>
                      <td>
                        <CategoryBadge category={inc.category} />
                      </td>
                      <td>
                        <SeverityBadge severity={inc.severity} />
                      </td>
                      <td>
                        <StatusBadge status={inc.status} />
                      </td>
                      <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {timeAgo(inc.updatedAt || inc.reportedAt)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: 'var(--color-primary)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                          }}
                        >
                          View Details <ChevronRight size={12} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Two-Column Grid: Recommended Actions & Recent Activity */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
          {/* Section 2: Recommended Next Actions */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <SectionHeader
              title="Recommended Next Actions"
              subtitle="Personalized steps to keep your university accounts safeguarded"
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {unresolvedReports.length > 0 && (
                <div
                  onClick={() => navigate(`/incidents/${unresolvedReports[0].id}`)}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.875rem',
                    padding: '0.875rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(245, 166, 35, 0.08)',
                    border: '1px solid rgba(245, 166, 35, 0.25)',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      background: 'rgba(245, 166, 35, 0.2)',
                      color: 'var(--color-warning)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <AlertTriangle size={16} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <strong style={{ fontSize: '0.8125rem', color: 'var(--text-primary)' }}>
                        Follow up on Report {unresolvedReports[0].reportNumber}
                      </strong>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--color-warning)', fontWeight: 600 }}>Active</span>
                    </div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem', lineHeight: 1.4 }}>
                      Review response recommendations generated for "{unresolvedReports[0].title}".
                    </p>
                  </div>
                </div>
              )}

              <div
                onClick={() => navigate('/tips')}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.875rem',
                  padding: '0.875rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-card-subtle, var(--bg-hover))',
                  border: '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    background: 'rgba(59, 130, 246, 0.15)',
                    color: 'var(--color-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Smartphone size={16} />
                </div>
                <div style={{ flex: 1 }}>
                  <strong style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', display: 'block' }}>
                    Turn on Two-Factor Authentication (2FA)
                  </strong>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem', lineHeight: 1.4 }}>
                    Enable 2-Step Verification on your student portal and email to block unauthorized logins.
                  </p>
                </div>
              </div>

              <div
                onClick={() => navigate('/check')}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.875rem',
                  padding: '0.875rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-card-subtle, var(--bg-hover))',
                  border: '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    background: 'rgba(48, 164, 108, 0.15)',
                    color: 'var(--color-success)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Search size={16} />
                </div>
                <div style={{ flex: 1 }}>
                  <strong style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', display: 'block' }}>
                    Always test unfamiliar URLs before signing in
                  </strong>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem', lineHeight: 1.4 }}>
                    Use the link scanner to detect counterfeit login portals and fake domain misspellings.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Recent Security Activity */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <SectionHeader
              title="Recent Security Activity"
              subtitle="Real audit trail of status updates and reports for your account"
            />

            {(summary?.recentActivity ?? []).length === 0 ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center' }}>
                <Clock size={28} style={{ color: 'var(--text-muted)', margin: '0 auto 0.75rem' }} />
                <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                  No recent security events logged for your account.
                </p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  When you submit reports or receive updates from analysts, they'll appear here.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                {(summary?.recentActivity ?? []).slice(0, 5).map((act) => (
                  <div
                    key={act.id}
                    onClick={() => act.incidentId && navigate(`/incidents/${act.incidentId}`)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.75rem',
                      cursor: act.incidentId ? 'pointer' : 'default',
                    }}
                  >
                    <div
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: 'var(--color-primary)',
                        marginTop: 6,
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                        {act.description}
                      </p>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                        {timeAgo(act.performedAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Section 4: Relevant Security Tips */}
        <div className="card" style={{ padding: '1.25rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1rem',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                Essential Security Tips for You
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.125rem' }}>
                Practical advice to guard against common scams and credential theft
              </p>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/tips')}
              style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
            >
              <span>Explore all safety tips</span>
              <ArrowUpRight size={13} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1rem',
            }}
          >
            <div
              onClick={() => navigate('/tips')}
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-card-subtle, var(--bg-hover))',
                border: '1px solid var(--border-subtle)',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <AlertTriangle size={16} style={{ color: 'var(--color-warning)' }} />
                <strong style={{ fontSize: '0.8125rem', color: 'var(--text-primary)' }}>
                  How to Spot Fake Urgency
                </strong>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                Scammers pressure you with messages like "Account closed in 2 hours". Legitimate organizations don't demand immediate compliance without notice.
              </p>
            </div>

            <div
              onClick={() => navigate('/tips')}
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-card-subtle, var(--bg-hover))',
                border: '1px solid var(--border-subtle)',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Key size={16} style={{ color: 'var(--color-primary)' }} />
                <strong style={{ fontSize: '0.8125rem', color: 'var(--text-primary)' }}>
                  Never Share Your One-Time Codes
                </strong>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                Your 6-digit OTP code or SMS login pin is like a secret key. University staff and IT will NEVER call or text asking for your code.
              </p>
            </div>

            <div
              onClick={() => navigate('/tips')}
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-card-subtle, var(--bg-hover))',
                border: '1px solid var(--border-subtle)',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Wifi size={16} style={{ color: 'var(--color-success)' }} />
                <strong style={{ fontSize: '0.8125rem', color: 'var(--text-primary)' }}>
                  Safe Habits on Public Wi-Fi
                </strong>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                Avoid accessing sensitive banking or student accounts on open cafe Wi-Fi. Use your phone's personal hotspot when possible.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: Security Analyst Workspace (SOC View)
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Analyst Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
            <span
              style={{
                fontSize: '0.6875rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                padding: '0.2rem 0.5rem',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(59, 130, 246, 0.15)',
                color: 'var(--color-primary)',
              }}
            >
              Security Analyst Console
            </span>
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Incident Triage & Threat Intelligence Overview
          </h1>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '0.125rem' }}>
            Live queue of reported threats, automated heuristic assessments, and active case response.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button variant="secondary" size="sm" onClick={() => navigate('/check')}>
            <Search size={14} /> Scan Link / Message
          </Button>
          <Button variant="secondary" size="sm" onClick={() => navigate('/copilot')}>
            <Bot size={14} /> AI Copilot
          </Button>
          <Button size="sm" onClick={() => navigate('/incidents')} id="analyst-view-queue-btn">
            View Incident Queue
          </Button>
        </div>
      </div>

      {/* Analyst Metrics Row (Real Database Data) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
        {/* Open Incidents */}
        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Open Incidents
            </span>
            <Inbox size={15} style={{ color: 'var(--color-primary)' }} />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            {summary?.openIncidents ?? 0}
          </div>
          <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Active investigations needing review
          </div>
        </div>

        {/* Critical & High-Risk Incidents */}
        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-critical-text)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Critical & High
            </span>
            <Flame size={15} style={{ color: 'var(--color-critical)' }} />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-critical-text)', letterSpacing: '-0.02em' }}>
            {summary?.criticalHighCount ?? summary?.highPriorityReports ?? 0}
          </div>
          <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Urgent triage priority
          </div>
        </div>

        {/* Unassigned Reports */}
        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-medium-text)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Unassigned Reports
            </span>
            <UserCheck size={15} style={{ color: 'var(--color-medium)' }} />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-medium-text)', letterSpacing: '-0.02em' }}>
            {summary?.unassignedReports ?? 0}
          </div>
          <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Awaiting initial triage assignment
          </div>
        </div>

        {/* Resolved Cases */}
        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-success-text)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Resolved Cases
            </span>
            <CheckCircle2 size={15} style={{ color: 'var(--color-success)' }} />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-success-text)', letterSpacing: '-0.02em' }}>
            {summary?.resolvedReports ?? 0}
          </div>
          <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Successfully mitigated
          </div>
        </div>
      </div>

      {/* Main Analyst Grid: Recently Updated Cases + Incident Trends */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)', gap: '1.25rem', alignItems: 'start' }}>
        {/* Left: Recently Updated Cases */}
        <div className="card">
          <SectionHeader
            title="Recently Updated Cases"
            subtitle="Latest incident activity across the organization"
            action={
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => navigate('/incidents')}
                style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
              >
                <span>View all cases</span>
                <ArrowUpRight size={13} />
              </button>
            }
          />

          {(summary?.recentIncidents ?? []).length === 0 ? (
            <EmptyState
              icon={<FileText size={24} />}
              title="No incidents logged"
              description="No incidents have been submitted in the database."
            />
          ) : (
            <div className="table-container" style={{ border: 'none' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Incident Title</th>
                    <th>Category</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Reporter</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {(summary?.recentIncidents ?? []).slice(0, 7).map((inc) => (
                    <tr
                      key={inc.id}
                      onClick={() => navigate(`/incidents/${inc.id}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {inc.reportNumber}
                      </td>
                      <td style={{ fontWeight: 500, maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {inc.title}
                      </td>
                      <td>
                        <CategoryBadge category={inc.category} />
                      </td>
                      <td>
                        <SeverityBadge severity={inc.severity} />
                      </td>
                      <td>
                        <StatusBadge status={inc.status} />
                      </td>
                      <td style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                        {inc.reporterName || 'Anonymous'}
                      </td>
                      <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {timeAgo(inc.updatedAt || inc.reportedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Incident Trends Using Actual Database Data */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Category Distribution */}
          <div className="card">
            <SectionHeader
              title="Threat Category Distribution"
              subtitle="Breakdown of incidents by threat type"
            />
            {catData.length === 0 ? (
              <EmptyState title="No data logged" description="Incidents in DB will populate this breakdown." />
            ) : (
              <div>
                <ResponsiveContainer width="100%" height={165}>
                  <PieChart>
                    <Pie
                      data={catData}
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={68}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {catData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} stroke="var(--bg-card)" strokeWidth={2} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: tooltipBg,
                        border: `1px solid ${tooltipBorder}`,
                        borderRadius: 6,
                        fontSize: 12,
                        color: 'var(--text-primary)',
                      }}
                      itemStyle={{ color: 'var(--text-secondary)' }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem 0.75rem', marginTop: '0.5rem', justifyContent: 'center' }}>
                  {catData.map((d) => (
                    <div key={d.name} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.6875rem', color: 'var(--text-secondary)' }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: d.color }} />
                      <span>{d.name}</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>({d.value})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Severity Breakdown */}
          <div className="card">
            <SectionHeader
              title="Incident Severity Breakdown"
              subtitle="Cases grouped by operational severity"
            />
            {sevData.length === 0 ? (
              <EmptyState title="No data logged" />
            ) : (
              <ResponsiveContainer width="100%" height={140}>
                <BarChart data={sevData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 2" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: tickFill, fontSize: 10 }}
                    axisLine={{ stroke: gridStroke }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: tickFill, fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: tooltipBg,
                      border: `1px solid ${tooltipBorder}`,
                      borderRadius: 6,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                    {sevData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Real Audit Activity */}
          <div className="card" style={{ padding: '1rem 1.25rem' }}>
            <SectionHeader
              title="Recent Audit Timeline"
              subtitle="Operational status updates across cases"
            />
            {(summary?.recentActivity ?? []).length === 0 ? (
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '1rem' }}>
                No recent activity recorded.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                {(summary?.recentActivity ?? []).slice(0, 5).map((act) => (
                  <div
                    key={act.id}
                    onClick={() => act.incidentId && navigate(`/incidents/${act.incidentId}`)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.625rem',
                      cursor: act.incidentId ? 'pointer' : 'default',
                    }}
                  >
                    <div
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: 'var(--color-primary)',
                        marginTop: 6,
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                        {act.description}
                      </p>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                        {timeAgo(act.performedAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
