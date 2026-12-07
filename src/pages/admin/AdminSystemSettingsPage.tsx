import { useEffect, useState } from 'react';
import { Server, Bell, Shield, CheckCircle, AlertTriangle, Save } from 'lucide-react';
import { Button, LoadingScreen, Alert } from '@/components/ui';
import { adminApi } from '@/services/apiClient';

export default function AdminSystemSettingsPage() {
  const [health, setHealth] = useState<any>(null);
  const [settings, setSettings] = useState<any>({
    email_notifications: true,
    critical_alert_webhook: true,
    auto_assign_critical: false,
    session_timeout_minutes: 60,
    require_mfa_for_admins: false,
    max_failed_logins: 5,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi.getSettings().then((res) => {
      if (res.ok && res.data) {
        setHealth(res.data.health);
        if (res.data.settings) setSettings(res.data.settings);
      } else {
        setError(res.error?.message || 'Failed to load system settings');
      }
      setLoading(false);
    });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    const res = await adminApi.updateSettings(settings);
    setSaving(false);
    if (res.ok) {
      setMessage('Platform settings saved and audited.');
    } else {
      setError(res.error?.message || 'Failed to save system settings');
    }
  }

  if (loading) return <LoadingScreen text="Loading system diagnostics & settings..." />;

  return (
    <div className="page-container" style={{ maxWidth: 880 }}>
      <div className="page-header">
        <h1 className="page-title">System Settings &amp; Diagnostics</h1>
        <p className="page-subtitle">Monitor live service health and configure platform-wide notification and session policies.</p>
      </div>

      {message && <Alert variant="success" icon={<CheckCircle size={15} />}>{message}</Alert>}
      {error && <Alert variant="danger" icon={<AlertTriangle size={15} />}>{error}</Alert>}

      {/* Service Health */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <Server size={16} style={{ color: 'var(--color-accent)' }} />
          <h2 style={{ fontSize: '0.9375rem', fontWeight: 600 }}>Live Service Health</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
          {[
            { label: 'Application Status', val: health?.application_status || 'operational' },
            { label: 'Database Connection', val: health?.database_status || 'healthy' },
            { label: 'AI Service Status', val: health?.ai_service_status || 'operational' },
            { label: 'Scanner Status', val: health?.scanner_status || 'operational' },
          ].map((item) => (
            <div key={item.label} style={{ padding: '0.75rem', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.label}</div>
              <div style={{ marginTop: '0.375rem' }}>
                <span className={`badge ${item.val === 'degraded' ? 'badge-danger' : 'badge-success'}`} style={{ textTransform: 'capitalize' }}>
                  {item.val}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Persistent Settings Form */}
      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Bell size={16} style={{ color: 'var(--color-accent)' }} />
            <h2 style={{ fontSize: '0.9375rem', fontWeight: 600 }}>Notification Settings</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.875rem', cursor: 'pointer' }}>
              <span>Enable email notifications for critical incidents</span>
              <input type="checkbox" checked={!!settings.email_notifications} onChange={(e) => setSettings({ ...settings, email_notifications: e.target.checked })} />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.875rem', cursor: 'pointer' }}>
              <span>Dispatch webhook alerts on critical escalations</span>
              <input type="checkbox" checked={!!settings.critical_alert_webhook} onChange={(e) => setSettings({ ...settings, critical_alert_webhook: e.target.checked })} />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.875rem', cursor: 'pointer' }}>
              <span>Auto-assign critical incidents to on-duty analysts</span>
              <input type="checkbox" checked={!!settings.auto_assign_critical} onChange={(e) => setSettings({ ...settings, auto_assign_critical: e.target.checked })} />
            </label>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Shield size={16} style={{ color: 'var(--color-accent)' }} />
            <h2 style={{ fontSize: '0.9375rem', fontWeight: 600 }}>Session &amp; Security Policies</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div>
              <label className="form-label">Session Timeout (minutes)</label>
              <input
                type="number"
                className="form-input"
                min={5}
                max={1440}
                value={settings.session_timeout_minutes}
                onChange={(e) => setSettings({ ...settings, session_timeout_minutes: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="form-label">Max Failed Login Attempts</label>
              <input
                type="number"
                className="form-input"
                min={3}
                max={20}
                value={settings.max_failed_logins}
                onChange={(e) => setSettings({ ...settings, max_failed_logins: Number(e.target.value) })}
              />
            </div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.875rem', cursor: 'pointer', marginTop: '1rem' }}>
            <span>Require MFA policy enforcement for Administrators</span>
            <input type="checkbox" checked={!!settings.require_mfa_for_admins} onChange={(e) => setSettings({ ...settings, require_mfa_for_admins: e.target.checked })} />
          </label>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button type="submit" variant="primary" disabled={saving}>
            <Save size={14} /> {saving ? 'Saving...' : 'Save Platform Settings'}
          </Button>
        </div>
      </form>
    </div>
  );
}
