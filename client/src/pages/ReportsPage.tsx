import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import FilterBar, { type FilterField } from '../components/FilterBar.js';
import DataTable, { type ColumnDef } from '../components/DataTable.js';
import { fetchVehicleReports, getExportCsvUrl, fetchMonthlyOperationalCosts } from '../api/reports.js';
import { type VehicleReportItem } from '../api/reports.js';
import { getCurrentUser } from '../api/auth.js';
import { HorizontalBar } from '../components/charts/HorizontalBar.js';
import { StackedBar } from '../components/charts/StackedBar.js';
import { exportFleetReportPdf } from '../lib/exportPdf.js';

export default function ReportsPage() {
  const currentUser = getCurrentUser();
  const isAnalyst = currentUser?.role === 'financial_analyst';

  const [useMock, setUseMock] = useState(true);
  const [activeTab, setActiveTab] = useState<'performance' | 'utilization' | 'costs'>('performance');
  const [filters, setFilters] = useState<Record<string, string>>({
    vehicleType: '',
    vehicleStatus: '',
    region: '',
  });

  const { data = [], isLoading, error } = useQuery({
    queryKey: ['vehicleReports', useMock, filters],
    queryFn: () => fetchVehicleReports(filters, useMock),
  });

  const { data: monthlyData = [] } = useQuery({
    queryKey: ['reportsMonthlyCosts', useMock],
    queryFn: () => fetchMonthlyOperationalCosts(12, useMock),
  });

  const filterFields: FilterField[] = [
    {
      name: 'vehicleType',
      label: 'Vehicle Type',
      type: 'select',
      options: [
        { label: 'Heavy Truck', value: 'Heavy Truck' },
        { label: 'Van', value: 'Van' },
        { label: 'Box Truck', value: 'Box Truck' },
        { label: 'Semi Truck', value: 'Semi Truck' },
      ],
    },
    {
      name: 'vehicleStatus',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'Available', value: 'Available' },
        { label: 'On Trip', value: 'OnTrip' },
        { label: 'In Shop (Maintenance)', value: 'InShop' },
        { label: 'Retired', value: 'Retired' },
      ],
    },
    {
      name: 'region',
      label: 'Region',
      type: 'select',
      options: [
        { label: 'North', value: 'North' },
        { label: 'South', value: 'South' },
        { label: 'East', value: 'East' },
        { label: 'West', value: 'West' },
      ],
    },
  ];

  const handleFilterChange = (name: string, value: string) => {
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleClearFilters = () => {
    setFilters({
      vehicleType: '',
      vehicleStatus: '',
      region: '',
    });
  };

  const handleExportCSV = () => {
    if (useMock) {
      const headers = ['ID', 'Registration Number', 'Name', 'Type', 'Odometer', 'Status', 'Acquisition Cost', 'Revenue', 'Fuel Cost', 'Maintenance Cost', 'Other Expenses', 'Total Operational Cost', 'Fuel Efficiency (km/L)', 'ROI (%)'];
      const rows = data.map((item: VehicleReportItem) => [
        item.id, item.registration_number, item.name, item.type, item.odometer, item.status, item.acquisition_cost, item.revenue, item.fuelCost, item.maintenanceCost, item.otherExpenses, item.totalOperationalCost, item.fuelEfficiency, item.roi,
      ]);
      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e: any[]) => e.map((val: any) => `"${val}"`).join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `fleet-report-mock-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const csvUrl = getExportCsvUrl(filters, false);
      const link = document.createElement('a');
      link.setAttribute('href', csvUrl);
      link.setAttribute('download', 'fleet-report.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleExportPdf = () => {
    exportFleetReportPdf(data as any, filters);
  };

  const baseColumns: ColumnDef<VehicleReportItem>[] = [
    {
      header: 'Vehicle Info',
      accessor: (row) => (
        <div>
          <div className="font-bold text-gray-900 dark:text-white">{row.name}</div>
          <div className="text-xs text-gray-500">{row.registration_number}</div>
        </div>
      ),
      sortKey: 'name',
    },
    { header: 'Type', accessor: 'type', sortKey: 'type' },
    {
      header: 'Status',
      accessor: (row) => {
        const badgeColors = {
          Available: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800',
          OnTrip: 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800',
          InShop: 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',
          Retired: 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800',
        };
        const color = badgeColors[row.status] || badgeColors.Available;
        return <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${color}`}>{row.status}</span>;
      },
      sortKey: 'status',
    },
    { header: 'Odometer', accessor: (row) => `${row.odometer.toLocaleString()} km`, sortKey: 'odometer' },
    { header: 'Fuel Eff.', accessor: (row) => `${row.fuelEfficiency} km/L`, sortKey: 'fuelEfficiency' },
    { header: 'Revenue', accessor: (row) => `₹${row.revenue.toLocaleString()}`, sortKey: 'revenue' },
    {
      header: 'Op Costs',
      accessor: (row) => (
        <div className="text-xs space-y-0.5">
          <div className="font-bold text-blue-600 dark:text-blue-400">₹{row.totalOperationalCost.toLocaleString()}</div>
        </div>
      ),
      sortKey: 'totalOperationalCost',
    },
    { header: 'Acq Cost', accessor: (row) => `₹${row.acquisition_cost.toLocaleString()}`, sortKey: 'acquisition_cost' },
    {
      header: 'ROI',
      accessor: (row) => (
        <span className={`font-bold ${row.roi >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{row.roi}%</span>
      ),
      sortKey: 'roi',
    },
  ];

  const analystColumns: ColumnDef<VehicleReportItem>[] = [
    {
      header: 'Rev/km',
      accessor: (row) => `₹${(row.revenue / Math.max(row.odometer, 1)).toFixed(2)}`,
    },
    {
      header: 'Cost/km',
      accessor: (row) => `₹${(row.totalOperationalCost / Math.max(row.odometer, 1)).toFixed(2)}`,
    },
    {
      header: 'Payback',
      accessor: (row) => {
        const profit = row.revenue - row.totalOperationalCost;
        if (profit <= 0) return <span className="text-rose-600 dark:text-rose-400 text-xs">N/A Negative ROI</span>;
        const years = row.acquisition_cost / profit;
        return `${years.toFixed(1)} yrs`;
      },
    },
  ];

  const columns = isAnalyst ? [...baseColumns, ...analystColumns] : baseColumns;

  // Chart data preps
  const maxTrips = Math.max(...data.map((d: any) => d.tripsCount), 1);
  const maxRevenue = Math.max(...data.map((d: any) => d.revenue), 1);
  
  const costPerVehicleData = [...data].sort((a, b) => b.totalOperationalCost - a.totalOperationalCost).map((v: any) => ({
    label: v.registration_number,
    value: v.totalOperationalCost,
    displayValue: `₹${v.totalOperationalCost.toLocaleString('en-IN')}`,
    color: 'bg-indigo-500'
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Fleet Reports</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Detailed operational costs, utilization rate, and calculated ROI per vehicle.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-gray-100 dark:bg-slate-800 p-0.5 rounded-xl border border-gray-200 dark:border-slate-700 flex">
            <button onClick={() => setUseMock(true)} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${useMock ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}>Mock Data</button>
            <button onClick={() => setUseMock(false)} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${!useMock ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}>Live Database</button>
          </div>
          <button onClick={handleExportCSV} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-700 shadow-sm transition print:hidden">
            Export CSV
          </button>
          <button onClick={handleExportPdf} className="flex items-center gap-2 px-4 py-2 bg-slate-800 dark:bg-slate-700 text-white text-sm font-bold rounded-xl hover:bg-slate-900 dark:hover:bg-slate-600 shadow-sm transition print:hidden">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            Export PDF
          </button>
        </div>
      </div>

      {!useMock && error && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 text-amber-800">
          <span className="text-amber-500">⚠</span>
          <div>
            <h5 className="font-bold text-sm">Failed to connect to live backend API</h5>
            <p className="text-xs mt-0.5">Error: {(error as Error).message}</p>
          </div>
        </div>
      )}

      <FilterBar fields={filterFields} filters={filters} onFilterChange={handleFilterChange} onClearFilters={handleClearFilters} title="Filter Fleet Vehicles" />

      {isAnalyst && (
        <div className="flex space-x-6 border-b border-gray-200 dark:border-slate-800 mb-6">
          <button className={`pb-2 px-1 text-sm font-semibold transition-all ${activeTab === 'performance' ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`} onClick={() => setActiveTab('performance')}>Vehicle Performance</button>
          <button className={`pb-2 px-1 text-sm font-semibold transition-all ${activeTab === 'utilization' ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`} onClick={() => setActiveTab('utilization')}>Fleet Utilization</button>
          <button className={`pb-2 px-1 text-sm font-semibold transition-all ${activeTab === 'costs' ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`} onClick={() => setActiveTab('costs')}>Cost Deep-Dive</button>
        </div>
      )}

      {(!isAnalyst || activeTab === 'performance') && (
        <>
          <DataTable columns={columns} data={data} loading={isLoading} emptyMessage="No vehicles match the selected criteria." searchable searchPlaceholder="Search by registration, name, type…" />
          {isAnalyst && (
            <div className="bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl p-5 text-sm text-slate-600 dark:text-slate-400 mt-6">
              <h5 className="font-bold text-slate-800 dark:text-slate-200 mb-2">ROI Formula</h5>
              <pre className="bg-white dark:bg-slate-900 p-4 rounded-lg border border-slate-200 dark:border-slate-700 font-mono text-xs overflow-x-auto">
{`┌─────────────────────────────────────────────────────────────┐
│  ROI Formula                                                │
│                                                             │
│       Revenue  −  (Maintenance + Fuel Costs)                │
│  ROI = ─────────────────────────────────────────            │
│                    Acquisition Cost                         │
│                                                             │
│  Revenue: aggregated from completed trip records            │
│  Costs: sum of fuel_logs.cost + maintenance_logs.cost       │
└─────────────────────────────────────────────────────────────┘`}
              </pre>
            </div>
          )}
        </>
      )}

      {isAnalyst && activeTab === 'utilization' && (
        <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl p-6 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Fleet Utilization vs Revenue</h3>
          <div className="relative w-full h-[400px] border-l-2 border-b-2 border-gray-200 dark:border-slate-700 p-4">
            {/* Y axis labels */}
            <div className="absolute -left-12 bottom-4 text-xs text-gray-500 dark:text-gray-400">₹0</div>
            <div className="absolute -left-16 top-0 text-xs text-gray-500 dark:text-gray-400">₹{maxRevenue.toLocaleString('en-IN')}</div>
            {/* X axis labels */}
            <div className="absolute left-0 -bottom-6 text-xs text-gray-500 dark:text-gray-400">0%</div>
            <div className="absolute right-0 -bottom-6 text-xs text-gray-500 dark:text-gray-400">100%</div>
            <div className="absolute w-full text-center -bottom-10 text-sm font-semibold text-gray-600 dark:text-gray-300">Utilization % (based on relative trips volume)</div>
            <div className="absolute h-full text-center -left-20 top-1/2 -rotate-90 text-sm font-semibold text-gray-600 dark:text-gray-300 whitespace-nowrap">Revenue Generated (₹)</div>

            {data.map((v: any, i: number) => {
              const utilPct = Math.min(100, Math.round((v.tripsCount / maxTrips) * 100));
              const revPct = Math.min(100, Math.round((v.revenue / maxRevenue) * 100));
              const size = Math.max(10, (v.acquisition_cost / 150000) * 40); // bubble size
              return (
                <div 
                  key={i} 
                  className="absolute transform -translate-x-1/2 translate-y-1/2 flex flex-col items-center group cursor-pointer"
                  style={{ left: `${utilPct}%`, bottom: `${revPct}%` }}
                >
                  <div 
                    className={`rounded-full opacity-70 border-2 transition-all group-hover:scale-110 ${v.roi < 0 ? 'bg-rose-500 border-rose-600' : 'bg-blue-500 border-blue-600'}`}
                    style={{ width: size, height: size }}
                  />
                  <div className="absolute top-full mt-1 bg-gray-900 text-white text-xs p-2 rounded shadow-lg opacity-0 group-hover:opacity-100 whitespace-nowrap z-10 pointer-events-none">
                    <strong>{v.registration_number}</strong><br/>
                    Util: {utilPct}%<br/>
                    Rev: ₹{v.revenue.toLocaleString('en-IN')}<br/>
                    ROI: {v.roi}%
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-16 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-lg text-sm text-gray-600 dark:text-gray-400 border border-slate-100 dark:border-slate-700">
            <strong>Insight:</strong> Bubbles sized by acquisition cost. Red bubbles indicate negative ROI. 
          </div>
        </div>
      )}

      {isAnalyst && activeTab === 'costs' && (
        <div className="grid grid-cols-1 gap-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Total Operational Cost Per Vehicle</h3>
            <HorizontalBar data={costPerVehicleData} />
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Monthly Cost Trend (12 Months)</h3>
            {isLoading ? <div>Loading...</div> : <StackedBar data={monthlyData} height={250} />}
          </div>
        </div>
      )}

    </div>
  );
}
