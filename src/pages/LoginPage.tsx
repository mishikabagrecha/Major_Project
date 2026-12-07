import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Shield, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button, Alert, ThemeToggle } from '@/components/ui';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/services/apiClient';
import type { LoginCredentials } from '@/types';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuthStore();
  const isSessionExpired = (location.state as any)?.reason === 'expired';
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState('');
  const [success, setSuccess] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<LoginCredentials>();

  async function onSubmit(data: LoginCredentials) {
    setApiError('');
    const result = await authApi.login(data);
    if (result.ok && result.data) {
      setSuccess(true);
      setAuth(result.data.user, result.data.token);
      setTimeout(() => {
        const role = result.data!.user.role;
        navigate(role === 'analyst' || role === 'admin' ? '/analyst' : '/dashboard', { replace: true });
      }, 300);
    } else {
      setApiError(result.error?.message ?? 'Authentication failed. Please verify credentials.');
    }
  }

  function fillDemoAccount(email: string, pass: string = 'password123') {
    setValue('email', email);
    setValue('password', pass);
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-base)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '1.5rem',
    }}>
      {/* Top action bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', maxWidth: '960px', margin: '0 auto' }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
          <div className="sidebar-logo-icon" style={{ width: 26, height: 26 }}>
            <Shield size={14} />
          </div>
          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>CyberShield AI</span>
        </Link>
        <ThemeToggle />
      </div>

      {/* Main card */}
      <div style={{ width: '100%', maxWidth: 400, margin: '2rem auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <h1 style={{ fontSize: '1.375rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            Sign in to Console
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem' }}>
            Access incident triage and threat intelligence tools
          </p>
        </div>

        <div className="card">
          {isSessionExpired && !apiError && !success && (
            <Alert variant="warning" icon={<AlertCircle size={15} />} style={{ marginBottom: '1rem' }}>
              Your session has expired. Please sign in to continue.
            </Alert>
          )}
          {success && (
            <Alert variant="success" icon={<CheckCircle size={15} />} style={{ marginBottom: '1rem' }}>
              Authenticated. Loading security workspace…
            </Alert>
          )}
          {apiError && (
            <Alert variant="danger" icon={<AlertCircle size={15} />} style={{ marginBottom: '1rem' }}>
              {apiError}
            </Alert>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="form-group">
              <label htmlFor="login-email" className="form-label">Work or University Email</label>
              <input
                id="login-email"
                type="email"
                className="form-input"
                placeholder="name@university.edu"
                autoComplete="email"
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Please enter a valid email address' },
                })}
              />
              {errors.email && <span className="form-error">{errors.email.message}</span>}
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor="login-password" className="form-label">Password</label>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Min. 8 characters</span>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 6, message: 'Password must be at least 6 characters' },
                  })}
                  style={{ paddingRight: '2.5rem' }}
                />
                <button
                  type="button"
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: 0,
                  }}
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  id="toggle-password-visibility"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && <span className="form-error">{errors.password.message}</span>}
            </div>

            <Button
              type="submit"
              loading={isSubmitting}
              disabled={isSubmitting}
              style={{ width: '100%', marginTop: '0.5rem' }}
              id="login-submit-btn"
            >
              {isSubmitting ? 'Verifying…' : 'Sign In'}
            </Button>
          </form>

          {/* Quick Demo Credential Autofill */}
          <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: '0.6875rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>
              Autofill Demo Credentials
            </span>
            <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoAccount('alice@university.edu', 'password123')}
                id="demo-login-student"
              >
                Student (Ananya)
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoAccount('bob@university.edu', 'password123')}
                id="demo-login-analyst"
              >
                Analyst (Rohan)
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoAccount('admin@university.edu', 'password123')}
                id="demo-login-admin"
              >
                Admin
              </button>
            </div>
          </div>
        </div>

        <p style={{ textAlign: 'center', marginTop: '1.25rem', color: 'var(--text-secondary)', fontSize: '0.8125rem' }}>
          Don't have an incident reporting account?{' '}
          <Link to="/register" style={{ fontWeight: 600 }}>Create account</Link>
        </p>
      </div>

      <div style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
        Authorized institutional access only · CyberShield AI v0.3
      </div>
    </div>
  );
}
