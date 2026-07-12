import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import KpiCard from '../components/KpiCard.js';
import RevenueBreakdown from '../components/RevenueBreakdown.js';
import { fetchDashboardKpis } from '../api/reports.js';
import { getCurrentUser } from '../api/auth.js';
import { getDriver } from '../api/drivers.js';
import { getTrips } from '../api/trips.js';
import { getFuelLogs } from '../api/fuelExpense.js';
import FinancialAnalystDashboard from '../components/FinancialAnalystDashboard.js';

export default function DashboardPage() {
  const navigate = useNavigate();
  const currentUser = getCurrentUser();
  const isDriver = currentUser?.role === 'driver';
  const isAnalyst = currentUser?.role === 'financial_analyst';

  if (isAnalyst) {
    return <FinancialAnalystDashboard />;
  }

  // State for Fleet Manager Dashboard
  const [useMock, setUseMock] = useState(true);
  const [filters, setFilters] = useState({
    vehicleType: '',
    vehicleStatus: '',
    region: '',
  });

  // Queries for Fleet Manager
  const managerKpisQuery = useQuery({
    queryKey: ['dashboardKpis', useMock, filters],
    queryFn: () => fetchDashboardKpis(filters, useMock),
    enabled: !isDriver,
  });

  // Queries for Driver
  const driverInfoQuery = useQuery({
    queryKey: ['driverInfo', currentUser?.driverId],
    queryFn: () => getDriver(currentUser!.driverId!),
    enabled: !!(isDriver && currentUser?.driverId),
  });

  const driverTripsQuery = useQuery({
    queryKey: ['driverTrips'],
    queryFn: getTrips,
    enabled: isDriver,
  });

  const driverFuelQuery = useQuery({
    queryKey: ['driverFuelLogs'],
    queryFn: getFuelLogs,
    enabled: isDriver,
  });

  if (isDriver) {
    const driverInfo = driverInfoQuery.data;
    const trips = driverTripsQuery.data || [];
    const fuelLogs = driverFuelQuery.data || [];
    const isLoading = driverInfoQuery.isLoading || driverTripsQuery.isLoading || driverFuelQuery.isLoading;

    const currentTrip = trips.find((t: any) => t.status === 'Dispatched');
    const completedTrips = trips.filter((t: any) => t.status === 'Completed');

    // Calculate Driver metrics
    const totalTrips = completedTrips.length;
    
    const now = new Date();
    const tripsThisMonth = completedTrips.filter((t: any) => {
      const d = new Date(t.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;

    const totalDistance = completedTrips.reduce((sum: number, t: any) => sum + (t.actual_distance || 0), 0);
    const totalFuel = fuelLogs.reduce((sum: number, f: any) => sum + (f.liters || 0), 0);

    const safetyScore = driverInfo?.safety_score ?? 0;

    let expiryDays = 0;
    if (driverInfo?.license_expiry) {
      const expiry = new Date(driverInfo.license_expiry);
      const diffTime = expiry.getTime() - now.getTime();
      expiryDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    const recentTrips = [...trips]
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    return (
      <div className="space-y-8 p-1">
        {/* Upper header block */}
        <div className="border-b border-gray-200 pb-5">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            Good morning, {driverInfo?.name || currentUser?.email.split('@')[0]} 👋
          </h1>
          <p className="text-sm text-gray-500 mt-1">Here is the status of your assigned vehicle, active trips, and logs.</p>
        </div>

        {/* Personal Status Banner */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl">🚗</span>
                <h2 className="text-xl font-bold text-white">{driverInfo?.name || currentUser?.email}</h2>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                  currentTrip ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}>
                  {currentTrip ? 'ON TRIP' : 'AVAILABLE'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-2 mt-4 text-sm text-slate-400">
                <div>
                  <span className="text-xs text-slate-500 block uppercase font-semibold">License Number</span>
                  <span className="text-white font-mono">{driverInfo?.license_number || '-'}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block uppercase font-semibold">License Expiry</span>
                  <span className={`${
                    expiryDays <= 30 ? 'text-red-400 font-bold' : expiryDays <= 90 ? 'text-amber-400 font-semibold' : 'text-slate-200'
                  }`}>
                    {driverInfo?.license_expiry ? new Date(driverInfo.license_expiry).toLocaleDateString() : '-'} 
                    {driverInfo?.license_expiry ? (expiryDays > 0 ? ` (${expiryDays} days)` : ' (Expired)') : ''}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block uppercase font-semibold">Safety Score</span>
                  <span className={`font-bold ${
                    safetyScore >= 90 ? 'text-emerald-400' : safetyScore >= 70 ? 'text-amber-400' : 'text-red-400'
                  }`}>
                    {safetyScore}/100
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-col items-start md:items-end justify-center">
              {!currentTrip ? (
                <button
                  onClick={() => navigate('/trips')}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-xl shadow transition active:scale-95 text-sm"
                >
                  + Create New Trip
                </button>
              ) : (
                <div className="md:text-right">
                  <span className="text-xs text-slate-500 block uppercase font-semibold">Active Trip</span>
                  <span className="text-white font-bold text-md block mt-0.5">
                    {currentTrip.source} → {currentTrip.destination}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    ID: #{currentTrip.id.substring(0,8)} ({currentTrip.vehicle.registration_number})
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <KpiCard
            title="Completed Trips"
            value={isLoading ? '-' : totalTrips}
            color="indigo"
            description="Lifetime completed trips"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
            loading={isLoading}
          />
          <KpiCard
            title="Trips This Month"
            value={isLoading ? '-' : tripsThisMonth}
            color="green"
            description="Trips in current calendar month"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            }
            loading={isLoading}
          />
          <KpiCard
            title="Total Distance"
            value={isLoading ? '-' : `${totalDistance.toLocaleString()} km`}
            color="blue"
            description="Aggregated driven distance"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            }
            loading={isLoading}
          />
          <KpiCard
            title="Fuel Logged"
            value={isLoading ? '-' : `${totalFuel.toLocaleString()} L`}
            color="yellow"
            description="Liters of fuel consumed"
            icon={
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
            }
            loading={isLoading}
          />
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-2xl border border-gray-150 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Activity (Last 5 Trips)</h3>
          <div className="space-y-4">
            {recentTrips.map((trip: any) => (
              <div key={trip.id} className="flex items-center justify-between p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-gray-200 transition">
                <div className="flex items-center gap-3">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    trip.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                    trip.status === 'Dispatched' ? 'bg-blue-100 text-blue-800' :
                    trip.status === 'Draft' ? 'bg-gray-100 text-gray-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {trip.status === 'Completed' ? '✓' : trip.status === 'Dispatched' ? '→' : '•'}
                  </span>
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{trip.source} → {trip.destination}</p>
                    <p className="text-xs text-gray-500 font-mono mt-0.5">#{trip.id.substring(0, 8)} • {new Date(trip.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-800">{trip.actual_distance || trip.planned_distance} km</p>
                  <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 uppercase ${
                    trip.status === 'Completed' ? 'bg-emerald-50 text-emerald-800' :
                    trip.status === 'Dispatched' ? 'bg-blue-55 text-blue-800 animate-pulse' :
                    trip.status === 'Draft' ? 'bg-gray-55 text-gray-800' : 'bg-red-55 text-red-800'
                  }`}>
                    {trip.status}
                  </span>
                </div>
              </div>
            ))}
            {recentTrips.length === 0 && !isLoading && (
              <p className="text-sm text-gray-500 text-center py-6">No recent trip activity.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Else render standard Fleet Dashboard for fleet_manager, safety_officer, etc.
  const { data, isLoading, error, refetch } = managerKpisQuery;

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

      {/* Filters Section */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <h3 className="text-xs font-bold text-gray-700 mb-3 uppercase tracking-wider">Dashboard Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Vehicle Type</label>
            <input 
              type="text" 
              placeholder="e.g. Van, Truck" 
              className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={filters.vehicleType}
              onChange={e => setFilters({...filters, vehicleType: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Vehicle Status</label>
            <select 
              className="w-full border border-gray-200 rounded-lg p-2 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={filters.vehicleStatus}
              onChange={e => setFilters({...filters, vehicleStatus: e.target.value})}
            >
              <option value="">All Statuses</option>
              <option value="Available">Available</option>
              <option value="OnTrip">On Trip</option>
              <option value="InShop">In Shop</option>
              <option value="Retired">Retired</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Region</label>
            <select 
              className="w-full border border-gray-200 rounded-lg p-2 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={filters.region}
              onChange={e => setFilters({...filters, region: e.target.value})}
            >
              <option value="">All Regions</option>
              <option value="North">North</option>
              <option value="South">South</option>
              <option value="East">East</option>
              <option value="West">West</option>
            </select>
          </div>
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

      {/* Data source indicator */}
      <div className="flex items-center justify-between bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
        <p className="text-sm text-gray-500">
          Showing data from:{' '}
          <span className={`font-semibold ${useMock ? 'text-amber-600' : 'text-emerald-600'}`}>
            {useMock ? 'Demo Dataset' : 'Live Database'}
          </span>
        </p>
        {!useMock && !error && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Connected
          </span>
        )}
      </div>

      {/* KPI Card grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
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

      {/* Visual Analytics & Charts Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col items-center">
          <h3 className="text-md font-bold text-gray-900 mb-4 self-start">Vehicle Status Breakdown</h3>
          <div className="relative w-48 h-48 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="40" fill="transparent" stroke="#f3f4f6" strokeWidth="8" />
              {(() => {
                const total = (data?.vehicles.available || 0) + (data?.vehicles.onTrip || 0) + (data?.vehicles.inShop || 0) + (data?.vehicles.retired || 0) || 1;
                const av = ((data?.vehicles.available || 0) / total) * 100;
                const ot = ((data?.vehicles.onTrip || 0) / total) * 100;
                const is = ((data?.vehicles.inShop || 0) / total) * 100;
                const rt = ((data?.vehicles.retired || 0) / total) * 100;

                const c = 2 * Math.PI * 40;
                const avD = (av / 100) * c;
                const otD = (ot / 100) * c;
                const isD = (is / 100) * c;
                const rtD = (rt / 100) * c;

                return (
                  <>
                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#10b981" strokeWidth="8" 
                      strokeDasharray={`${avD} ${c}`} strokeDashoffset={0} />
                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#3b82f6" strokeWidth="8" 
                      strokeDasharray={`${otD} ${c}`} strokeDashoffset={-avD} />
                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#f59e0b" strokeWidth="8" 
                      strokeDasharray={`${isD} ${c}`} strokeDashoffset={-(avD + otD)} />
                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#64748b" strokeWidth="8" 
                      strokeDasharray={`${rtD} ${c}`} strokeDashoffset={-(avD + otD + isD)} />
                  </>
                );
              })()}
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-3xl font-black text-gray-800">{isLoading ? '-' : (data?.vehicles.total ?? 0)}</span>
              <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">Total Vehicles</span>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4 mt-6 w-full text-xs font-semibold text-gray-600">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
              <span>Available: {data?.vehicles.available ?? 0}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-500 shrink-0" />
              <span>On Trip: {data?.vehicles.onTrip ?? 0}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-500 shrink-0" />
              <span>In Shop: {data?.vehicles.inShop ?? 0}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-slate-500 shrink-0" />
              <span>Retired: {data?.vehicles.retired ?? 0}</span>
            </div>
          </div>
        </div>

        <RevenueBreakdown useMock={useMock} />
      </div>
    </div>
  );
}
