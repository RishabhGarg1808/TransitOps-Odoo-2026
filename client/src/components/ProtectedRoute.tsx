import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getToken, getCurrentUser } from '../api/auth.js';

const ROUTE_ROLE_GATES: Record<string, string[]> = {
  '/vehicles': ['fleet_manager'],
  '/maintenance': ['fleet_manager'],
  '/reports': ['fleet_manager', 'financial_analyst'],
  '/documents': ['fleet_manager'],
  '/drivers': ['fleet_manager', 'safety_officer'],
};

export default function ProtectedRoute() {
  const token = getToken();
  const user = getCurrentUser();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (user) {
    const matchingGateKey = Object.keys(ROUTE_ROLE_GATES).find((path) =>
      location.pathname === path || location.pathname.startsWith(path + '/')
    );
    if (matchingGateKey) {
      const allowedRoles = ROUTE_ROLE_GATES[matchingGateKey];
      if (!allowedRoles.includes(user.role)) {
        return <Navigate to="/" replace />;
      }
    }
  }

  return <Outlet />;
}
