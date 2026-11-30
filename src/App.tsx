import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { useAuthStore } from '@/store/authStore';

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

export function App() {
  const { isAuthenticated, user } = useAuthStore();

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={isAuthenticated ? <Navigate to={user?.role === 'analyst' || user?.role === 'admin' ? '/analyst' : '/dashboard'} replace /> : <LoginPage />} />
        <Route path="/register" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <RegisterPage />} />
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
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
