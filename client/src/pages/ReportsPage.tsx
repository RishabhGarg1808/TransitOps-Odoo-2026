import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import FilterBar, { type FilterField } from '../components/FilterBar.js';
import DataTable, { type ColumnDef } from '../components/DataTable.js';
import { fetchVehicleReports, getExportCsvUrl } from '../api/reports.js';
import { type VehicleReportItem } from '../api/__mocks__/reports.js';

export default function ReportsPage() {
  const [useMock, setUseMock] = useState(true);
  const [filters, setFilters] = useState<Record<string, string>>({
    vehicleType: '',
    vehicleStatus: '',
    region: '',
  });

  const { data = [], isLoading, error } = useQuery({
    queryKey: ['vehicleReports', useMock, filters],
    queryFn: () => fetchVehicleReports(filters, useMock),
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

  // CSV download trigger
  const handleExportCSV = () => {
    if (useMock) {
      // Generate client-side CSV for mock data
      const headers = ['ID', 'Registration Number', 'Name', 'Type', 'Odometer', 'Status', 'Acquisition Cost', 'Revenue', 'Fuel Cost', 'Maintenance Cost', 'Other Expenses', 'Total Operational Cost', 'Fuel Efficiency (km/L)', 'ROI (%)'];
      const rows = data.map((item: VehicleReportItem) => [
        item.id,
        item.registration_number,
        item.name,
        item.type,
        item.odometer,
        item.status,
        item.acquisition_cost,
        item.revenue,
        item.fuelCost,
        item.maintenanceCost,
        item.otherExpenses,
        item.totalOperationalCost,
        item.fuelEfficiency,
        item.roi,
      ]);

      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), ...rows.map((e: any[]) => e.map((val: any) => `"${val}"`).join(','))].join('\n');
      
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `fleet-report-mock-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      // Trigger download from live backend CSV export route
      const csvUrl = getExportCsvUrl(filters, false);
      const link = document.createElement('a');
      link.setAttribute('href', csvUrl);
      link.setAttribute('download', 'fleet-report.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const columns: ColumnDef<VehicleReportItem>[] = [
    {
      header: 'Vehicle Info',
      accessor: (row) => (
        <div>
          <div className="font-bold text-gray-900">{row.name}</div>
          <div className="text-xs text-gray-500">{row.registration_number}</div>
        </div>
      ),
      sortKey: 'name',
    },
    {
      header: 'Type',
      accessor: 'type',
      sortKey: 'type',
    },
    {
      header: 'Status',
      accessor: (row) => {
        const badgeColors = {
          Available: 'bg-emerald-50 text-emerald-700 border-emerald-100',
          OnTrip: 'bg-blue-50 text-blue-700 border-blue-100',
          InShop: 'bg-amber-50 text-amber-700 border-amber-100',
          Retired: 'bg-rose-50 text-rose-700 border-rose-100',
        };
        const color = badgeColors[row.status] || badgeColors.Available;
        return (
          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${color}`}>
            {row.status}
          </span>
        );
      },
      sortKey: 'status',
    },
    {
      header: 'Odometer',
      accessor: (row) => `${row.odometer.toLocaleString()} km`,
      sortKey: 'odometer',
    },
    {
      header: 'Fuel Efficiency',
      accessor: (row) => `${row.fuelEfficiency} km/L`,
      sortKey: 'fuelEfficiency',
    },
    {
      header: 'Revenue',
      accessor: (row) => `₹${row.revenue.toLocaleString()}`,
      sortKey: 'revenue',
    },
    {
      header: 'Operational Costs',
      accessor: (row) => (
        <div className="text-xs space-y-0.5">
          <div><span className="text-gray-400">Fuel:</span> ₹{row.fuelCost.toLocaleString()}</div>
          <div><span className="text-gray-400">Maint:</span> ₹{row.maintenanceCost.toLocaleString()}</div>
          <div><span className="text-gray-400">Other:</span> ₹{row.otherExpenses.toLocaleString()}</div>
          <div className="font-bold text-blue-600"><span className="text-gray-400">Total:</span> ₹{row.totalOperationalCost.toLocaleString()}</div>
        </div>
      ),
      sortKey: 'totalOperationalCost',
    },
    {
      header: 'Acquisition Cost',
      accessor: (row) => `₹${row.acquisition_cost.toLocaleString()}`,
      sortKey: 'acquisition_cost',
    },
    {
      header: 'ROI',
      accessor: (row) => (
        <div>
          <span className={`font-bold ${row.roi >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {row.roi}%
          </span>
        </div>
      ),
      sortKey: 'roi',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Fleet Reports</h1>
          <p className="text-sm text-gray-500 mt-1">Detailed operational costs, utilization rate, and calculated ROI per vehicle.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-gray-100 p-0.5 rounded-xl border border-gray-200 flex">
            <button
              onClick={() => setUseMock(true)}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                useMock
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Mock Data
            </button>
            <button
              onClick={() => setUseMock(false)}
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
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-700 shadow-sm hover:shadow transition print:hidden"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export CSV
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white text-sm font-bold rounded-xl hover:bg-slate-900 shadow-sm hover:shadow transition print:hidden"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Export PDF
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
              The live reports endpoint might not be fully mounted or running. Switch to Mock Data above for a demo-ready presentation. Error: {(error as Error).message}
            </p>
          </div>
        </div>
      )}

      {/* Filter component */}
      <FilterBar
        fields={filterFields}
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
        title="Filter Fleet Vehicles"
      />

      {/* Data table */}
      <DataTable
        columns={columns}
        data={data}
        loading={isLoading}
        emptyMessage="No vehicles match the selected criteria."
      />

      {/* Business rules & ROI warning explanation */}
      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 text-sm text-slate-600">
        <h5 className="font-bold text-slate-800 mb-2">Metrics Definition and Assumptions</h5>
        <ul className="list-disc list-inside space-y-1 text-xs">
          <li><strong>Fuel Efficiency:</strong> Calculated as vehicle planned or actual distance divided by total fuel consumed (liters).</li>
          <li><strong>Operational Cost:</strong> Sum of all fuel logs, closed maintenance ticket costs, and other administrative expenses for that vehicle.</li>
          <li><strong>ROI (Return on Investment):</strong> Calculated using the formula: <code>(Revenue - Operational Cost) / Acquisition Cost</code>. Revenue is aggregated directly from completed Trip records in Indian Rupees (₹).</li>
        </ul>
      </div>
    </div>
  );
}
