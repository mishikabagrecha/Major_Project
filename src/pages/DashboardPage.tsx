import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  AlertTriangle,
  CheckCircle,
  Flame,
  Plus,
  ArrowRight,
  Clock,
  Activity,
  ArrowUpRight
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
  Card,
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
import { timeAgo, categoryLabel } from '@/lib/utils';
import type { DashboardSummary } from '@/types';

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

const STATUS_COLORS: Record<string, string> = {
  submitted: '#687385',
  new: '#687385',
  under_review: '#F5A623',
  analysing: '#3B82F6',
  analyzed: '#3B82F6',
  analyst_reviewed: '#8B5CF6',
  resolved: '#30A46C',
  closed: '#475569',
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

  if (loading) return <LoadingScreen text="Loading security overview…" />;

  const isLight = theme === 'light';
  const gridStroke = isLight ? '#E5E7EB' : '#222935';
  const tickFill = isLight ? '#6B7280' : '#8C97A7';
  const tooltipBg = isLight ? '#FFFFFF' : '#1D232C';
  const tooltipBorder = isLight ? '#E5E7EB' : '#3E4756';

  const catData = (summary?.categoryDistribution ?? []).map((d) => ({
    name: categoryLabel(d.category),
    value: d.count,
    color: CATEGORY_COLORS[d.category] ?? '#687385',
  }));

  const statusData = (summary?.statusBreakdown ?? []).map((d) => ({
    name: d.status.replace(/_/g, ' '),
    count: d.count,
    color: STATUS_COLORS[d.status] ?? '#687385',
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Incident Overview
          </h1>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '0.125rem' }}>
            Active security incidents and triage summary for {user?.name}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button variant="secondary" size="sm" onClick={() => navigate('/incidents')}>
            View All Cases
          </Button>
          <Button size="sm" onClick={() => navigate('/incidents/report')} id="dashboard-report-btn">
            <Plus size={14} /> Report Incident
          </Button>
        </div>
      </div>

      {/* Metrics Bar with Varied Proportions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Total Submissions</span>
            <FileText size={15} style={{ color: 'var(--text-muted)' }} />
          </div>
          <div style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            {summary?.totalReports ?? 0}
          </div>
          <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Recorded incidents in case vault
          </div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--color-medium-text)' }}>Active Investigation</span>
            <AlertTriangle size={15} style={{ color: 'var(--color-medium)' }} />
          </div>
          <div style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            {summary?.openIncidents ?? 0}
          </div>
          <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Awaiting triage or SOC assessment
          </div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--color-critical-text)' }}>Critical & High</span>
            <Flame size={15} style={{ color: 'var(--color-critical)' }} />
          </div>
          <div style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--color-critical-text)', letterSpacing: '-0.02em' }}>
            {summary?.highPriorityReports ?? 0}
          </div>
          <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Requires priority containment
          </div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--color-success-text)' }}>Resolved</span>
            <CheckCircle size={15} style={{ color: 'var(--color-success)' }} />
          </div>
          <div style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--color-success-text)', letterSpacing: '-0.02em' }}>
            {summary?.resolvedReports ?? 0}
          </div>
          <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Successfully remediated
          </div>
        </div>
      </div>

      {/* Main Grid: Recent Cases + Category Distribution */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)', gap: '1.25rem', alignItems: 'start' }}>
        {/* Left: Recent Incident Queue */}
        <div className="card">
          <SectionHeader
            title="Recent Incidents"
            subtitle="Latest submitted events awaiting resolution"
            action={
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => navigate('/incidents')}
                style={{ fontSize: '0.75rem' }}
              >
                View all cases <ArrowUpRight size={13} />
              </button>
            }
          />

          {(summary?.recentIncidents ?? []).length === 0 ? (
            <EmptyState
              icon={<FileText size={24} />}
              title="No incidents logged"
              description="Your account has no reported cybersecurity events."
              action={
                <Button size="sm" onClick={() => navigate('/incidents/report')}>
                  Report an Incident
                </Button>
              }
            />
          ) : (
            <div className="table-container" style={{ border: 'none' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Incident</th>
                    <th>Category</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Reported</th>
                  </tr>
                </thead>
                <tbody>
                  {summary!.recentIncidents.slice(0, 5).map((inc) => (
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
                        {timeAgo(inc.reportedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Distribution & Breakdown */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Categories */}
          <div className="card">
            <SectionHeader
              title="Threat Distribution"
              subtitle="Breakdown by incident category"
            />
            {catData.length === 0 ? (
              <EmptyState title="No data logged" description="Submit an incident to view distribution." />
            ) : (
              <div>
                <ResponsiveContainer width="100%" height={170}>
                  <PieChart>
                    <Pie
                      data={catData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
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

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem 0.75rem', marginTop: '0.5rem', justifyContent: 'center' }}>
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

          {/* Status Breakdown Bar */}
          <div className="card">
            <SectionHeader
              title="Pipeline Triage Status"
              subtitle="Cases by operational status"
            />
            {statusData.length === 0 ? (
              <EmptyState title="No data logged" />
            ) : (
              <ResponsiveContainer width="100%" height={140}>
                <BarChart data={statusData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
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
                    {statusData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
