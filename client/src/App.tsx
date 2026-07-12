import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Layout from './components/Layout.js';
import ProtectedRoute from './components/ProtectedRoute.js';
import LoginPage from './pages/LoginPage.js';
import DashboardPage from './pages/DashboardPage.js';
import VehiclesPage from './pages/VehiclesPage.js';
import DriversPage from './pages/DriversPage.js';
import TripsPage from './pages/TripsPage.js';
import MaintenancePage from './pages/MaintenancePage.js';
import FuelExpensesPage from './pages/FuelExpensesPage.js';
import ReportsPage from './pages/ReportsPage.js';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public route */}
          <Route path="/login" element={<LoginPage />} />

          {/* All routes inside Layout require authentication */}
          <Route path="/" element={<Layout />}>
            <Route element={<ProtectedRoute />}>
              {/* TODO (Plan B): VehiclesPage and DriversPage have their own token-check blocks
                  (VehiclesPage lines 76-89, DriversPage lines 84-96) that are now redundant
                  since ProtectedRoute handles the redirect. Plan B agent should remove those. */}
              <Route index element={<DashboardPage />} />
              <Route path="vehicles" element={<VehiclesPage />} />
              <Route path="drivers" element={<DriversPage />} />
              <Route path="trips" element={<TripsPage />} />
              <Route path="maintenance" element={<MaintenancePage />} />
              <Route path="fuel-expenses" element={<FuelExpensesPage />} />
              <Route path="reports" element={<ReportsPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}


export default App;
