import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import KpiCard from '../components/KpiCard.js';
import { fetchDashboardKpis } from '../api/reports.js';

export default function DashboardPage() {
  const [useMock, setUseMock] = useState(true);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboardKpis', useMock],
    queryFn: () => fetchDashboardKpis({}, useMock),
  });

  // Calculate fleet utilization based on formula:
  // (vehicles with status OnTrip) / (total non-Retired vehicles) * 100
  // Since we get the totals from the API, let's compute or use the API utilization rate
  const activeVehicles = data ? (data.vehicles.total - (data.vehicles.retired || 0)) : 0;
  const onTripVehicles = data ? data.vehicles.onTrip : 0;
  const utilizationRate = activeVehicles > 0 
    ? Math.round((onTripVehicles / activeVehicles) * 1000) / 10 
    : 0;

  return (
    <div className="space-y-8 p-1">
      {/* Upper header block */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Fleet Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Real-time status, trip activity, and operational efficiency metrics.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-gray-100 p-0.5 rounded-xl border border-gray-200 flex">
            <button
              onClick={() => { setUseMock(true); }}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                useMock
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Mock Data
            </button>
            <button
              onClick={() => { setUseMock(false); }}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                !useMock
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Live Database
            </button>
          </div>
          <button
            onClick={() => refetch()}
            className="p-2 text-gray-500 hover:text-gray-900 bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow transition"
            title="Refresh dashboard"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.228 9H18.02" />
            </svg>
          </button>
        </div>
      </div>

      {/* Integration warning banner */}
      {!useMock && error && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 text-amber-800">
          <svg className="w-6 h-6 shrink-0 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <h5 className="font-bold text-sm">Failed to connect to live backend API</h5>
            <p className="text-xs mt-0.5 text-amber-700">
              The live reports module might not be fully mounted or running. Switch to Mock Data above for a demo-ready presentation. Error: {(error as Error).message}
            </p>
          </div>
        </div>
      )}

      {/* Track mock vs real state checklist */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
            Person C Integration Tracker
          </span>
          <h4 className="text-sm font-bold text-gray-800 mt-2">KPI Endpoint Verification</h4>
        </div>
        <div className="flex flex-wrap gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${useMock ? 'bg-amber-400' : 'bg-emerald-500'}`} />
            <span>Dashboard KPIs: {useMock ? 'MOCKED' : 'LIVE'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${useMock ? 'bg-amber-400' : 'bg-emerald-500'}`} />
            <span>Fleet Utilization: {useMock ? 'MOCKED' : 'LIVE'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${useMock ? 'bg-amber-400' : 'bg-emerald-500'}`} />
            <span>CSV Export Endpoint: {useMock ? 'MOCKED' : 'LIVE'}</span>
          </div>
        </div>
      </div>

      {/* KPI Card grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Active Vehicles */}
        <KpiCard
          title="Active Vehicles"
          value={isLoading ? '-' : (data?.vehicles.total ?? 0)}
          color="indigo"
          description="Total non-retired vehicles in fleet"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
            </svg>
          }
          loading={isLoading}
        />

        {/* Available Vehicles */}
        <KpiCard
          title="Available Vehicles"
          value={isLoading ? '-' : (data?.vehicles.available ?? 0)}
          color="green"
          description="Ready to be dispatched"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          loading={isLoading}
        />

        {/* Vehicles in Maintenance */}
        <KpiCard
          title="In Maintenance"
          value={isLoading ? '-' : (data?.vehicles.inShop ?? 0)}
          color="yellow"
          description="Currently InShop for repairs"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          }
          loading={isLoading}
        />

        {/* Fleet Utilization */}
        <KpiCard
          title="Fleet Utilization"
          value={isLoading ? '-' : `${useMock ? (data?.utilizationRate ?? 0) : utilizationRate}%`}
          color="blue"
          description="Percentage of fleet on trips"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          }
          loading={isLoading}
        />
      </div>

      {/* Second KPI grid for Trips and Drivers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <KpiCard
          title="Active Trips"
          value={isLoading ? '-' : (data?.trips.active ?? 0)}
          color="indigo"
          description="Trips currently Dispatched"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          }
          loading={isLoading}
        />

        <KpiCard
          title="Pending Trips"
          value={isLoading ? '-' : (data?.trips.pending !== undefined ? data.trips.pending : (data ? (data.trips.total - data.trips.completed - data.trips.active) : 0))}
          color="slate"
          description="Trips in Draft status"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          loading={isLoading}
        />

        <KpiCard
          title="Drivers On Duty"
          value={isLoading ? '-' : (data?.drivers.onDuty !== undefined ? data.drivers.onDuty : (data ? (data.drivers.total - data.drivers.available) : 0))}
          color="green"
          description="Active drivers assigned to trips"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          }
          loading={isLoading}
        />
      </div>

      {/* Financials & Operations Summary */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <h3 className="text-lg font-bold text-gray-900 mb-6">Financial Operational Breakdown</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="border-r border-gray-100 pr-4 last:border-0">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Fuel Cost</span>
            <div className="text-2xl font-black text-gray-900 mt-1">
              ₹{isLoading ? '0.00' : (data?.financials.totalFuelCost ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-gray-400 mt-1">Aggregated trip fuel expenses</p>
          </div>
          
          <div className="border-r border-gray-100 pr-4 last:border-0">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Maintenance Cost</span>
            <div className="text-2xl font-black text-gray-900 mt-1">
              ₹{isLoading ? '0.00' : (data?.financials.totalMaintenanceCost ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-gray-400 mt-1">Closed workshop log costs</p>
          </div>

          <div className="border-r border-gray-100 pr-4 last:border-0">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Other Expenses</span>
            <div className="text-2xl font-black text-gray-900 mt-1">
              ₹{isLoading ? '0.00' : (data?.financials.totalOtherExpenses ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-gray-400 mt-1">Tolls, insurance, registration</p>
          </div>

          <div>
            <span className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Total Operational Cost</span>
            <div className="text-2xl font-black text-blue-600 mt-1">
              ₹{isLoading ? '0.00' : (data?.financials.totalOperationalCost ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-gray-400 mt-1">Sum of all vehicle overheads</p>
          </div>
        </div>
      </div>
    </div>
  );
}
