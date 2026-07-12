import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import KpiCard from './KpiCard.js';
import { fetchDashboardKpis, fetchVehicleReports, fetchMonthlyOperationalCosts } from '../api/reports.js';
import { DonutChart } from './charts/DonutChart.js';
import { HorizontalBar } from './charts/HorizontalBar.js';
import { StackedBar } from './charts/StackedBar.js';

export default function FinancialAnalystDashboard() {
  const [useMock, setUseMock] = useState(true);

  const dashboardQuery = useQuery({
    queryKey: ['analystDashboard', useMock],
    queryFn: () => fetchDashboardKpis({}, useMock),
  });

  const vehiclesQuery = useQuery({
    queryKey: ['analystVehicles', useMock],
    queryFn: () => fetchVehicleReports({}, useMock),
  });

  const monthlyCostsQuery = useQuery({
    queryKey: ['analystMonthlyCosts', useMock],
    queryFn: () => fetchMonthlyOperationalCosts(6, useMock),
  });

  const isLoading = dashboardQuery.isLoading || vehiclesQuery.isLoading || monthlyCostsQuery.isLoading;
  const dbData = dashboardQuery.data;
  const vehiclesData = vehiclesQuery.data || [];
  const monthlyData = monthlyCostsQuery.data || [];

  const totalFuelCost = dbData?.financials?.totalFuelCost || 0;
  const totalMaintenanceCost = dbData?.financials?.totalMaintenanceCost || 0;
  const totalOtherExpenses = dbData?.financials?.totalOtherExpenses || 0;
  const totalOpCost = totalFuelCost + totalMaintenanceCost + totalOtherExpenses;
  
  const completedTripsCount = dbData?.trips?.completed || 1;
  const avgCostPerTrip = completedTripsCount > 0 ? (totalOpCost / completedTripsCount) : 0;

  const vehiclesWithEff = vehiclesData.filter((v: any) => v.fuelEfficiency > 0);
  const avgFuelEff = vehiclesWithEff.length > 0 
    ? vehiclesWithEff.reduce((sum: number, v: any) => sum + v.fuelEfficiency, 0) / vehiclesWithEff.length 
    : 0;

  const totalRevenue = vehiclesData.reduce((sum: number, v: any) => sum + (v.revenue || 0), 0);
  const totalAcquisition = vehiclesData.reduce((sum: number, v: any) => sum + (v.acquisition_cost || 0), 0);
  const fleetRoi = totalAcquisition > 0 ? ((totalRevenue - totalOpCost) / totalAcquisition) * 100 : 0;

  const anomalies: { type: string, msg: string }[] = [];
  vehiclesData.forEach((v: any) => {
    if (v.roi < 0) {
      anomalies.push({ type: 'roi', msg: `Negative ROI: ${v.registration_number} ROI is ${v.roi}%. Consider reviewing its operational schedule.` });
    }
    if (v.fuelEfficiency > 0 && v.fuelEfficiency < (avgFuelEff * 0.7)) {
      anomalies.push({ type: 'efficiency', msg: `Low Efficiency: ${v.registration_number} fuel efficiency (${v.fuelEfficiency} km/L) is below fleet average.` });
    }
  });

  const donutData = [
    { label: 'Fuel', value: totalFuelCost, color: '#3b82f6' },
    { label: 'Maintenance', value: totalMaintenanceCost, color: '#f59e0b' },
    { label: 'Other', value: totalOtherExpenses, color: '#64748b' },
  ];

  const effBarData = [...vehiclesData]
    .sort((a, b) => b.fuelEfficiency - a.fuelEfficiency)
    .slice(0, 5)
    .map(v => ({
      label: v.registration_number,
      value: v.fuelEfficiency,
      displayValue: `${v.fuelEfficiency} km/L`,
      color: 'bg-blue-500'
    }));

  const roiBarData = [...vehiclesData]
    .sort((a, b) => b.roi - a.roi)
    .map(v => ({
      label: v.registration_number,
      value: v.roi,
      displayValue: `${v.roi > 0 ? '+' : ''}${v.roi}%`,
      isNegative: v.roi < 0
    }));

  return (
    <div className="space-y-8 p-1">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Finance Overview</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Review operational expenses, fleet ROI, and financial analytics.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-gray-100 dark:bg-slate-800 p-0.5 rounded-xl border border-gray-200 dark:border-slate-700 flex">
            <button
              onClick={() => setUseMock(true)}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                useMock ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Mock Data
            </button>
            <button
              onClick={() => setUseMock(false)}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                !useMock ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Live Database
            </button>
          </div>
        </div>
      </div>

      {anomalies.length > 0 && (
        <div className="flex flex-col gap-2">
          {anomalies.slice(0, 3).map((a, i) => (
            <div key={i} className={`p-3 rounded-lg border flex gap-3 text-sm font-medium ${
              a.type === 'roi' ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-900/20 dark:border-rose-800 dark:text-rose-300' :
              'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-300'
            }`}>
              <span>{a.type === 'roi' ? '📉' : '⚠'}</span>
              <span>{a.msg}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard
          title="Total Operational Cost"
          value={isLoading ? '-' : `₹${totalOpCost.toLocaleString('en-IN')}`}
          color="indigo"
          description="Sum of all expenses"
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
          loading={isLoading}
        />
        <KpiCard
          title="Average Cost Per Trip"
          value={isLoading ? '-' : `₹${Math.round(avgCostPerTrip).toLocaleString('en-IN')}`}
          color="blue"
          description="Total Op Cost / Completed Trips"
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
          loading={isLoading}
        />
        <KpiCard
          title="Fleet Avg Efficiency"
          value={isLoading ? '-' : `${avgFuelEff.toFixed(1)} km/L`}
          color="green"
          description="Across active vehicles"
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>}
          loading={isLoading}
        />
        <KpiCard
          title="Fleet Aggregate ROI"
          value={isLoading ? '-' : `${fleetRoi > 0 ? '+' : ''}${fleetRoi.toFixed(1)}%`}
          color={fleetRoi >= 0 ? 'green' : 'red'}
          description="(Rev - Cost) / Acq Cost"
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
          loading={isLoading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Monthly Cost Breakdown (Last 6 Months)</h3>
          {isLoading ? (
            <div className="h-48 flex justify-center items-center">Loading...</div>
          ) : (
            <StackedBar data={monthlyData} height={240} />
          )}
        </div>
        
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-6 shadow-sm flex flex-col items-center">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white self-start mb-6">Cost Distribution</h3>
          {isLoading ? (
            <div className="h-48 flex justify-center items-center">Loading...</div>
          ) : (
            <>
              <DonutChart data={donutData} label={`₹${totalOpCost.toLocaleString('en-IN')}`} subLabel="Total Cost" />
              <div className="flex gap-4 mt-8 w-full justify-center text-sm font-medium">
                <div className="flex items-center gap-1"><span className="w-3 h-3 bg-blue-500 rounded-full"></span><span className="text-gray-900 dark:text-white">Fuel</span></div>
                <div className="flex items-center gap-1"><span className="w-3 h-3 bg-amber-500 rounded-full"></span><span className="text-gray-900 dark:text-white">Maintenance</span></div>
                <div className="flex items-center gap-1"><span className="w-3 h-3 bg-slate-500 rounded-full"></span><span className="text-gray-900 dark:text-white">Other</span></div>
              </div>
            </>
          )}
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">ROI per Vehicle</h3>
          {isLoading ? (
            <div className="h-48 flex justify-center items-center">Loading...</div>
          ) : (
            <HorizontalBar data={roiBarData} showNegativeScale={true} />
          )}
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Top Fuel Efficiency (km/L)</h3>
          {isLoading ? (
            <div className="h-48 flex justify-center items-center">Loading...</div>
          ) : (
            <HorizontalBar data={effBarData} />
          )}
        </div>
      </div>
    </div>
  );
}
