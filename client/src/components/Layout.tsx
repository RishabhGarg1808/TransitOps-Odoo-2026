import { Link, Outlet } from 'react-router-dom';

export default function Layout() {
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <nav className="bg-slate-800 text-white shadow print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <span className="font-bold text-xl tracking-wider text-blue-400">TransitOps</span>
              <div className="hidden md:block ml-10 flex items-baseline space-x-4">
                <Link to="/" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-slate-700">Dashboard</Link>
                <Link to="/vehicles" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-slate-700">Vehicles</Link>
                <Link to="/drivers" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-slate-700">Drivers</Link>
                <Link to="/trips" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-slate-700">Trips</Link>
                <Link to="/maintenance" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-slate-700">Maintenance</Link>
                <Link to="/fuel-expenses" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-slate-700">Fuel & Expenses</Link>
                <Link to="/reports" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-slate-700">Reports</Link>
              </div>
            </div>
            <div className="flex items-center">
              <Link to="/login" className="bg-blue-600 px-4 py-2 rounded text-sm hover:bg-blue-700 transition">Login</Link>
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
