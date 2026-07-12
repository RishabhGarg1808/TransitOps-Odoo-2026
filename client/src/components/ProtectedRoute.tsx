import { Navigate, Outlet } from 'react-router-dom';
import { getToken } from '../api/auth.js';

/**
 * ProtectedRoute — redirects unauthenticated users to /login.
 * Wrap any route group with this to enforce auth at the router level,
 * rather than checking the token inside every individual page component.
 */
export default function ProtectedRoute() {
  return getToken() ? <Outlet /> : <Navigate to="/login" replace />;
}
