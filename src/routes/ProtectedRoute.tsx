import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore, isTokenExpired } from '@/store/authStore';
import type { UserRole } from '@/types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole | UserRole[];
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { isAuthenticated, user, token, logout } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated || !token || isTokenExpired(token)) {
    if (isAuthenticated || token) {
      logout();
    }
    return <Navigate to="/login" state={{ from: location, reason: 'expired' }} replace />;
  }

  if (requiredRole) {
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (!user || !roles.includes(user.role)) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <>{children}</>;
}
