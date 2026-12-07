import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  FileWarning,
  Clock,
  AlertTriangle,
  Activity,
  Server,
  RefreshCw,
  CheckCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { LoadingScreen, Alert, Button } from '@/components/ui';
import { adminApi } from '@/services/apiClient';
import { timeAgo } from '@/lib/utils';

export default function AdminOverviewPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadOverview() {
    setLoading(true);
    setError('');
    const res = await adminApi.getOverview();
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      setError(res.error?.message || 'Failed to load admin overview');
    }
    setLoading(false);
  }

  useEffect(() => {
    loadOverview();
  }, []);

  if (loading) return <LoadingScreen text="Loading platform overview..." />;

  if (error) {
    return (
      <div className="page-container">
        <Alert variant="danger" icon={<AlertTriangle size={16} />}>
          {error}
        </Alert>
      </div>
    );
  }

  const metrics = data?.metrics || {};
  const health = data?.system_health || {};
  const trends = data?.incident_trends || [];
  const activity = data?.recent_activity || [];

  const kpis = [
    { label: 'Total Registered Users', value: metrics.total_users ?? 0, icon: Users, color: 'var(--color-accent)', to: '/admin/users' },
    { label: 'Active Analysts', value: metrics.active_analysts ?? 0, icon: UserCheck, color: 'var(--color-success)', to: '/admin/analysts' },
    { label: 'Total Incidents', value: metrics.total_incidents ?? 0, icon: FileWarning, color: 'var(--text-primary)', to: '/admin/incidents' },
    { label: 'Unresolved Incidents', value: metrics.unresolved_incidents ?? 0, icon: Clock, color: 'var(--color-warning)', to: '/admin/incidents' },
    { label: 'Critical Incidents', value: metrics.critical_incidents ?? 0, icon: AlertTriangle, color: 'var(--color-danger)', to: '/admin/incidents' },
  ];

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">Admin Platform Overview</h1>
          <p className="page-subtitle">Real-time cybersecurity operations, user governance, and system health telemetry.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={loadOverview}>
          <RefreshCw size={13} /> Refresh
        </Button>
      </div>

      {/* KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Link key={k.label} to={k.to} className="card" style={{ textDecoration: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{k.label}</div>
                <div style={{ fontSize: '1.625rem', fontWeight: 700, color: k.color, marginTop: '0.25rem' }}>{k.value}</div>
              </div>
              <Icon size={20} style={{ color: k.color, opacity: 0.85 }} />
            </Link>
          );
        })}
      </div>

      {/* Trends & System Health */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)', gap: '1.25rem', marginBottom: '1.5rem' }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={15} style={{ color: 'var(--color-accent)' }} />
              <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)' }}>14-Day Incident Trends</h2>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total vs Critical</span>
          </div>
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} tickFormatter={(v) => v.slice(5)} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', fontSize: '0.75rem' }} />
                <Area type="monotone" dataKey="total" name="Total Incidents" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.18} />
                <Area type="monotone" dataKey="critical" name="Critical" stroke="#f87171" fill="#f87171" fillOpacity={0.22} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* System Health */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Server size={15} style={{ color: 'var(--color-accent)' }} />
            <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)' }}>System Health</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {[
              { label: 'Application Server', status: health.application_status || 'operational' },
              { label: 'PostgreSQL Database', status: health.database_status || 'healthy' },
              { label: 'AI Threat Classifier', status: health.ai_service_status || 'operational' },
              { label: 'URL & Message Scanner', status: health.scanner_status || 'operational' },
            ].map((item) => (
              <div key={item.label} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.625rem 0.75rem',
                background: 'var(--bg-elevated)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
              }}>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', fontWeight: 500 }}>{item.label}</span>
                <span className={`badge ${item.status === 'degraded' ? 'badge-danger' : 'badge-success'}`} style={{ textTransform: 'capitalize' }}>
                  <CheckCircle size={11} /> {item.status}
                </span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: '0.875rem', textAlign: 'right' }}>
            <Link to="/admin/settings" style={{ fontSize: '0.75rem', color: 'var(--color-accent)', textDecoration: 'none' }}>
              Manage System Settings →
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Platform Activity */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)' }}>Recent Platform Activity</h2>
          <Link to="/admin/audit-logs" style={{ fontSize: '0.75rem', color: 'var(--color-accent)', textDecoration: 'none' }}>
            View Full Audit Logs →
          </Link>
        </div>
        {activity.length === 0 ? (
          <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', padding: '1rem 0' }}>No recent platform activity recorded.</div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Record ID</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((act: any) => (
                  <tr key={act.id}>
                    <td>
                      <div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: '0.8125rem' }}>{act.actor_name}</div>
                      {act.actor_email && <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>{act.actor_email}</div>}
                    </td>
                    <td><span className="badge badge-info" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6875rem' }}>{act.action}</span></td>
                    <td style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{act.entity_type}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{act.entity_id || '—'}</td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{timeAgo(act.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
