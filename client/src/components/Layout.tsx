import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getToken, getCurrentUser, logout } from '../api/auth.js';
import { useDarkMode } from '../hooks/useDarkMode.js';

const NAV_BY_ROLE: Record<string, { to: string; label: string; exact?: boolean }[]> = {
  fleet_manager: [
    { to: '/', label: 'Dashboard', exact: true },
    { to: '/vehicles', label: 'Vehicles' },
    { to: '/drivers', label: 'Drivers' },
    { to: '/trips', label: 'Trips' },
    { to: '/maintenance', label: 'Maintenance' },
    { to: '/fuel-expenses', label: 'Fuel & Expenses' },
    { to: '/reports', label: 'Reports' },
    { to: '/documents', label: 'Documents' },
  ],
  safety_officer: [
    { to: '/', label: 'Safety Overview', exact: true },
    { to: '/drivers', label: 'Drivers' },
    { to: '/trips', label: 'Trip Monitor' },
  ],
  driver: [
    { to: '/', label: 'My Dashboard', exact: true },
    { to: '/trips', label: 'My Trips' },
    { to: '/fuel-expenses', label: 'Fuel Log' },
  ],
  financial_analyst: [
    { to: '/', label: 'Finance Overview', exact: true },
    { to: '/fuel-expenses', label: 'Expenses' },
    { to: '/reports', label: 'Reports' },
  ],
};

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
  const { dark, toggle } = useDarkMode();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (to: string, exact?: boolean) => {
    if (exact) return location.pathname === to;
    return location.pathname === to || location.pathname.startsWith(to + '/');
  };

  const navLinks = user ? (NAV_BY_ROLE[user.role] ?? []) : [];

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-slate-950 flex flex-col text-slate-800 dark:text-slate-100 transition-colors duration-200">
      <nav className="bg-slate-800 dark:bg-slate-900 text-white shadow print:hidden border-b border-slate-700/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-8">
              <Link to="/" className="font-bold text-xl tracking-wider text-blue-400 shrink-0">
                TransitOps
              </Link>

              {/* Desktop nav links */}
              <div className="hidden md:flex items-baseline space-x-1">
                {navLinks.map(({ to, label, exact }) => (
                  <Link
                    key={to}
                    to={to}
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive(to, exact)
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-700 hover:text-white dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Auth and Settings section */}
            <div className="flex items-center gap-3">
              {/* Dark mode toggle */}
              <button
                onClick={toggle}
                className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors border border-slate-600"
                aria-label="Toggle Dark Mode"
              >
                {dark ? (
                  <svg className="w-5 h-5 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 9H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.364l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                )}
              </button>

              {token && user ? (
                <>
                  {/* Role badge */}
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-700 dark:bg-slate-800 text-xs font-semibold text-slate-300 border border-slate-600 dark:border-slate-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    {ROLE_LABELS[user.role] ?? user.role}
                  </span>
                  {/* Logout */}
                  <button
                    onClick={handleLogout}
                    className="bg-slate-700 hover:bg-red-600 border border-slate-600 hover:border-red-500 px-4 py-1.5 rounded-lg text-sm font-medium text-slate-200 hover:text-white transition-colors cursor-pointer"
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
