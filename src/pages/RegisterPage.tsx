import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Eye, EyeOff, AlertCircle, CheckCircle, Check } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button, Alert, ThemeToggle } from '@/components/ui';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/services/apiClient';
import type { RegisterData } from '@/types';

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: '8+ chars', ok: password.length >= 8 },
    { label: 'Uppercase', ok: /[A-Z]/.test(password) },
    { label: 'Number', ok: /[0-9]/.test(password) },
  ];
  const score = checks.filter((c) => c.ok).length;
  const colors = ['var(--color-critical)', 'var(--color-medium)', 'var(--color-success)'];

  if (!password) return null;

  return (
    <div style={{ marginTop: '0.375rem' }}>
      <div style={{ display: 'flex', gap: '3px', marginBottom: '0.375rem' }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: 3,
              borderRadius: 1,
              background: i < score ? colors[score - 1] : 'var(--border-subtle)',
              transition: 'background var(--transition-fast)',
            }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        {checks.map((c) => (
          <span
            key={c.label}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              fontSize: '0.6875rem',
              color: c.ok ? 'var(--color-success-text)' : 'var(--text-muted)',
            }}
          >
            <Check size={10} /> {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState('');
  const [success, setSuccess] = useState(false);

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<RegisterData>();
  const password = watch('password', '');

  async function onSubmit(data: RegisterData) {
    setApiError('');
    const result = await authApi.register(data);
    if (result.ok && result.data) {
      setSuccess(true);
      setAuth(result.data.user, result.data.token);
      setTimeout(() => navigate('/dashboard', { replace: true }), 400);
    } else {
      setApiError(result.error?.message ?? 'Account creation failed. Please try again.');
    }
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
      <div style={{ width: '100%', maxWidth: 420, margin: '2rem auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <h1 style={{ fontSize: '1.375rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            Create Reporting Account
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem' }}>
            Register to report incidents and track security notifications
          </p>
        </div>

        <div className="card">
          {success && (
            <Alert variant="success" icon={<CheckCircle size={15} />} style={{ marginBottom: '1rem' }}>
              Account registered successfully. Redirecting to console…
            </Alert>
          )}
          {apiError && (
            <Alert variant="danger" icon={<AlertCircle size={15} />} style={{ marginBottom: '1rem' }}>
              {apiError}
            </Alert>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="form-group">
              <label htmlFor="reg-name" className="form-label">Full Name</label>
              <input
                id="reg-name"
                type="text"
                className="form-input"
                placeholder="Alex Morgan"
                autoComplete="name"
                {...register('name', { required: 'Full name is required' })}
              />
              {errors.name && <span className="form-error">{errors.name.message}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="reg-email" className="form-label">University / Organization Email</label>
              <input
                id="reg-email"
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
              <label htmlFor="reg-password" className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Min. 8 characters"
                  autoComplete="new-password"
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 8, message: 'Password must be at least 8 characters' },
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
                  id="toggle-register-password-visibility"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <PasswordStrength password={password} />
              {errors.password && <span className="form-error">{errors.password.message}</span>}
            </div>

            <Button
              type="submit"
              loading={isSubmitting}
              disabled={isSubmitting}
              style={{ width: '100%', marginTop: '0.5rem' }}
              id="register-submit-btn"
            >
              {isSubmitting ? 'Creating account…' : 'Create Account'}
            </Button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: '1.25rem', color: 'var(--text-secondary)', fontSize: '0.8125rem' }}>
          Already registered?{' '}
          <Link to="/login" style={{ fontWeight: 600 }}>Sign in</Link>
        </p>
      </div>

      <div style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
        Encrypted storage · Academic SOC prototype · CyberShield AI
      </div>
    </div>
  );
}
