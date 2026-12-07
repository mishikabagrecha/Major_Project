import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { Shield, User, Bell, Lock, Sun, Moon } from 'lucide-react';
import { Card, Avatar, Badge, Button } from '@/components/ui';

export default function SettingsPage() {
  const { user } = useAuthStore();
  const { theme, setTheme } = useThemeStore();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '760px', margin: '0 auto' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          Workspace Settings
        </h1>
        <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: '0.125rem' }}>
          Manage your interface theme, account profile, and alert preferences.
        </p>
      </div>

      {/* Theme Selection Section */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <Sun size={15} style={{ color: 'var(--color-accent)' }} />
          <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            Appearance & Color Theme
          </h2>
        </div>
        <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
          Choose between deep dark charcoal mode or clean high-contrast light mode. Your preference is persisted in browser storage.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn"
            onClick={() => setTheme('dark')}
            style={{
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '0.5rem',
              background: '#101318',
              border: `2px solid ${theme === 'dark' ? 'var(--color-accent)' : '#303743'}`,
              borderRadius: 'var(--radius-sm)',
              color: '#F1F4F8',
              cursor: 'pointer',
              textAlign: 'left',
              whiteSpace: 'normal',
            }}
            id="theme-select-dark"
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Moon size={15} style={{ color: '#6BA6F8' }} />
                <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>Dark Theme</span>
              </div>
              {theme === 'dark' && (
                <span className="badge badge-info" style={{ fontSize: '0.625rem' }}>Active</span>
              )}
            </div>
            <span style={{ fontSize: '0.75rem', color: '#9AA5B4' }}>
              Deep charcoal background (#101318) with restrained cyan accents.
            </span>
          </button>

          <button
            type="button"
            className="btn"
            onClick={() => setTheme('light')}
            style={{
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '0.5rem',
              background: '#FFFFFF',
              border: `2px solid ${theme === 'light' ? 'var(--color-accent)' : '#E0E4EA'}`,
              borderRadius: 'var(--radius-sm)',
              color: '#202631',
              cursor: 'pointer',
              textAlign: 'left',
              whiteSpace: 'normal',
            }}
            id="theme-select-light"
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sun size={15} style={{ color: '#245FC7' }} />
                <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>Light Theme</span>
              </div>
              {theme === 'light' && (
                <span className="badge badge-info" style={{ fontSize: '0.625rem' }}>Active</span>
              )}
            </div>
            <span style={{ fontSize: '0.75rem', color: '#687385' }}>
              Clean off-white background (#F5F6F8) with deep royal blue accents.
            </span>
          </button>
        </div>
      </div>

      {/* Profile Section */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <User size={15} style={{ color: 'var(--color-accent)' }} />
          <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            Account & Identity
          </h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
          <Avatar name={user?.name ?? 'User'} size="lg" />
          <div>
            <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text-primary)' }}>{user?.name}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>{user?.email}</div>
            <div style={{ marginTop: '0.35rem' }}>
              <span className="badge badge-neutral" style={{ textTransform: 'uppercase' }}>
                Role: {user?.role}
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input type="text" className="form-input" defaultValue={user?.name} disabled />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" className="form-input" defaultValue={user?.email} disabled />
          </div>
        </div>
      </div>

      {/* Security Credentials */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <Lock size={15} style={{ color: 'var(--color-accent)' }} />
          <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            Security & Authentication
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
          {[
            { label: 'Password Encryption', value: 'Bcrypt Argon2ID Hash', status: 'Active' },
            { label: 'Session Token', value: 'JWT Bearer Authentication', status: 'Active' },
            { label: 'Database Storage', value: 'PostgreSQL 16 TLS', status: 'Connected' },
          ].map((item) => (
            <div
              key={item.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.625rem 0.875rem',
                background: 'var(--bg-hover)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.8125rem',
              }}
            >
              <div>
                <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{item.label}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.value}</div>
              </div>
              <span className="badge badge-success" style={{ fontSize: '0.6875rem' }}>
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
