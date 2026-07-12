import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getToken, getCurrentUser, logout } from '../api/auth.js';

const NAV_LINKS = [
  { to: '/', label: 'Dashboard', exact: true },
  { to: '/vehicles', label: 'Vehicles' },
  { to: '/drivers', label: 'Drivers' },
  { to: '/trips', label: 'Trips' },
  { to: '/maintenance', label: 'Maintenance' },
  { to: '/fuel-expenses', label: 'Fuel & Expenses' },
  { to: '/reports', label: 'Reports' },
];

const ROLE_LABELS: Record<string, string> = {
  fleet_manager: 'Fleet Manager',
  safety_officer: 'Safety Officer',
  financial_analyst: 'Financial Analyst',
  driver: 'Driver',
};

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = getToken();
  const user = getCurrentUser();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (to: string, exact?: boolean) => {
    if (exact) return location.pathname === to;
    return location.pathname === to || location.pathname.startsWith(to + '/');
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <nav className="bg-slate-800 text-white shadow print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-8">
              <Link to="/" className="font-bold text-xl tracking-wider text-blue-400 shrink-0">
                TransitOps
              </Link>

              {/* Desktop nav links */}
              <div className="hidden md:flex items-baseline space-x-1">
                {NAV_LINKS.map(({ to, label, exact }) => (
                  <Link
                    key={to}
                    to={to}
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive(to, exact)
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Auth section */}
            <div className="flex items-center gap-3">
              {token && user ? (
                <>
                  {/* Role badge */}
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-700 text-xs font-semibold text-slate-300 border border-slate-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    {ROLE_LABELS[user.role] ?? user.role}
                  </span>
                  {/* Logout */}
                  <button
                    onClick={handleLogout}
                    className="bg-slate-700 hover:bg-red-600 border border-slate-600 hover:border-red-500 px-4 py-1.5 rounded-lg text-sm font-medium text-slate-200 hover:text-white transition-colors"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  className="bg-blue-600 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors"
                >
                  Login
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-grow max-w-7xl w-full mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
