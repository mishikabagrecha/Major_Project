import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/services/apiClient';

export default function DemoEntryPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  useEffect(() => {
    // Attempt login with seeded user
    authApi.login({ email: 'alice@university.edu', password: 'password123' }).then((res) => {
      if (res.ok && res.data) {
        setAuth(res.data.user, res.data.token);
        navigate('/dashboard', { replace: true });
      } else {
        // Fallback for mock mode
        authApi.login({ email: 'alice@demo.cybershield', password: 'demo1234' }).then((mockRes) => {
          if (mockRes.ok && mockRes.data) {
            setAuth(mockRes.data.user, mockRes.data.token);
            navigate('/dashboard', { replace: true });
          } else {
            navigate('/login', { replace: true });
          }
        });
      }
    });
  }, []);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-base)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '1.25rem',
    }}>
      <div className="sidebar-logo-icon" style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)' }}>
        <Shield size={24} />
      </div>
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
          Initializing Demo Workspace…
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
          Configuring student identity profile and incident repository
        </p>
      </div>
      <div className="spinner" style={{ width: 24, height: 24 }} />
    </div>
  );
}
