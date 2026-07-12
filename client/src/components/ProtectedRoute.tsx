import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getToken, getCurrentUser } from '../api/auth.js';

/**
 * ProtectedRoute — redirects unauthenticated users to /login.
 * Wrap any route group with this to enforce auth at the router level,
 * rather than checking the token inside every individual page component.
 */
export default function ProtectedRoute() {
  const token = getToken();
  const user = getCurrentUser();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Role-based path authorization
  if (user?.role === 'driver') {
    const blockedPaths = ['/vehicles', '/maintenance', '/reports', '/drivers'];
    if (blockedPaths.some(path => location.pathname.startsWith(path))) {
      return <Navigate to="/" replace />;
    }
  }

  return <Outlet />;
}
