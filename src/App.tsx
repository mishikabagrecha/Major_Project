import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { useAuthStore, isTokenExpired } from '@/store/authStore';

// Pages
import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import DemoEntryPage from '@/pages/DemoEntryPage';
import DashboardPage from '@/pages/DashboardPage';
import IncidentsPage from '@/pages/IncidentsPage';
import IncidentDetailPage from '@/pages/IncidentDetailPage';
import ReportIncidentPage from '@/pages/ReportIncidentPage';
import CopilotPage from '@/pages/CopilotPage';
import AnalystConsolePage from '@/pages/AnalystConsolePage';
import SettingsPage from '@/pages/SettingsPage';
import CheckSuspiciousPage from '@/pages/CheckSuspiciousPage';
import SecurityTipsPage from '@/pages/SecurityTipsPage';
import AdminOverviewPage from '@/pages/admin/AdminOverviewPage';
import AdminUsersPage from '@/pages/admin/AdminUsersPage';
import AdminAnalystsPage from '@/pages/admin/AdminAnalystsPage';
import AdminIncidentsPage from '@/pages/admin/AdminIncidentsPage';
import AdminAuditLogsPage from '@/pages/admin/AdminAuditLogsPage';
import AdminSystemSettingsPage from '@/pages/admin/AdminSystemSettingsPage';

export function App() {
  const { isAuthenticated, token, user } = useAuthStore();
  const isAuthed = isAuthenticated && !isTokenExpired(token);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={isAuthed ? <Navigate to={user?.role === 'admin' ? '/admin' : user?.role === 'analyst' ? '/analyst' : '/dashboard'} replace /> : <LoginPage />} />
        <Route path="/register" element={isAuthed ? <Navigate to="/dashboard" replace /> : <RegisterPage />} />
        <Route path="/demo" element={<DemoEntryPage />} />

        {/* Protected app routes */}
        <Route element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }>
          {/* Dashboard */}
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Incidents */}
          <Route path="/incidents" element={<IncidentsPage />} />
          <Route path="/incidents/report" element={<ReportIncidentPage />} />
          <Route path="/incidents/:id" element={<IncidentDetailPage />} />

          {/* AI Copilot */}
          <Route path="/copilot" element={<CopilotPage />} />
          <Route path="/copilot/:incidentId" element={<CopilotPage />} />

          {/* Quick Check & Security Tips */}
          <Route path="/check" element={<CheckSuspiciousPage />} />
          <Route path="/tips" element={<SecurityTipsPage />} />

          {/* Analyst Console — requires analyst or admin role */}
          <Route path="/analyst" element={
            <ProtectedRoute requiredRole={['analyst', 'admin']}>
              <AnalystConsolePage />
            </ProtectedRoute>
          } />
          <Route path="/analyst/incidents" element={
            <ProtectedRoute requiredRole={['analyst', 'admin']}>
              <AnalystConsolePage />
            </ProtectedRoute>
          } />

          {/* Settings */}
          <Route path="/settings" element={<SettingsPage />} />

          {/* Admin Portal — requires admin role */}
          <Route path="/admin" element={<ProtectedRoute requiredRole={['admin']}><AdminOverviewPage /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute requiredRole={['admin']}><AdminUsersPage /></ProtectedRoute>} />
          <Route path="/admin/analysts" element={<ProtectedRoute requiredRole={['admin']}><AdminAnalystsPage /></ProtectedRoute>} />
          <Route path="/admin/incidents" element={<ProtectedRoute requiredRole={['admin']}><AdminIncidentsPage /></ProtectedRoute>} />
          <Route path="/admin/audit-logs" element={<ProtectedRoute requiredRole={['admin']}><AdminAuditLogsPage /></ProtectedRoute>} />
          <Route path="/admin/settings" element={<ProtectedRoute requiredRole={['admin']}><AdminSystemSettingsPage /></ProtectedRoute>} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
