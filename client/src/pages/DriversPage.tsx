import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { driverCreateSchema } from 'shared';
import type { DriverCreateInput, DriverStatus } from 'shared';
import { getDrivers, createDriver, updateDriver, sendDriverReminder } from '../api/drivers.js';
import { getToken, getCurrentUser } from '../api/auth.js';
import { useToast } from '../components/Toast.js';

interface Driver {
  id: string;
  name: string;
  license_number: string;
  license_category: string;
  license_expiry: string;
  contact_number: string;
  safety_score: number;
  status: DriverStatus;
  createdAt: string;
  updatedAt: string;
}

export default function DriversPage() {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();
  const today = new Date();

  // Route guarding
  const token = getToken();
  const currentUser = getCurrentUser();

  // Filters and search state
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [expiredFilter, setExpiredFilter] = useState<boolean | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortField, setSortField] = useState<'name' | 'expiry' | 'score' | 'status'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Register driver modal/drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // React Hook Form
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DriverCreateInput>({
    defaultValues: {
      name: '',
      license_number: '',
      license_category: '',
      license_expiry: new Date().toISOString().split('T')[0] as any,
      contact_number: '',
      safety_score: 100,
      status: 'Available',
    },
  });

  // Queries
  const { data: drivers = [], isLoading, error: queryError } = useQuery({
    queryKey: ['drivers', statusFilter, expiredFilter],
    queryFn: () => getDrivers({ status: statusFilter || undefined, expired: expiredFilter }),
    enabled: !!token,
  });

  // Fetch all drivers once for calculations, regardless of filters
  const { data: allDrivers = [] } = useQuery({
    queryKey: ['drivers-stats'],
    queryFn: () => getDrivers(),
    enabled: !!token,
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: createDriver,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      queryClient.invalidateQueries({ queryKey: ['drivers-stats'] });
      setIsDrawerOpen(false);
      reset();
      setFormError(null);
      success('Driver registered successfully');
    },
    onError: (err: any) => {
      setFormError(err.message || 'Failed to register driver.');
      toastError(err.message || 'Failed to register driver');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<DriverCreateInput> }) => updateDriver(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      queryClient.invalidateQueries({ queryKey: ['drivers-stats'] });
      success('Driver details updated');
      if (selectedDriver && selectedDriver.id === variables.id) {
        // Refresh detail modal
        const updated = queryClient.getQueryData<Driver[]>(['drivers'])?.find(d => d.id === variables.id);
        if (updated) setSelectedDriver(updated);
      }
    },
    onError: (err: any) => {
      toastError(err.message || 'Failed to update driver');
    },
  });

  // Reminder mutation
  const reminderMutation = useMutation({
    mutationFn: (driverId: string) => sendDriverReminder(driverId),
    onSuccess: (res) => {
      success(res.message || 'License expiry reminder sent!');
    },
    onError: (err: any) => {
      toastError(err.message || 'Failed to send reminder email');
    },
  });

  const isFleetManager = currentUser?.role === 'fleet_manager';
  const isSafetyOfficer = currentUser?.role === 'safety_officer';
  const canManageStatus = isFleetManager || isSafetyOfficer;

  const onSubmit = (data: DriverCreateInput) => {
    setFormError(null);
    const parsed = driverCreateSchema.safeParse({
      ...data,
      license_expiry: new Date(data.license_expiry),
      safety_score: Number(data.safety_score),
    });

    if (!parsed.success) {
      setFormError(parsed.error.errors[0]?.message || 'Invalid input data');
      return;
    }

    createMutation.mutate(parsed.data);
  };

  const handleStatusChange = (id: string, newStatus: DriverStatus) => {
    updateMutation.mutate({ id, data: { status: newStatus } });
  };

  // Sort and Filter logic
  const handleSort = (field: 'name' | 'expiry' | 'score' | 'status') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const filteredDrivers = drivers
    .filter((driver) => {
      const matchSearch =
        driver.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        driver.license_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        driver.contact_number.toLowerCase().includes(searchTerm.toLowerCase());
      return matchSearch;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (sortField === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortField === 'expiry') {
        comparison = new Date(a.license_expiry).getTime() - new Date(b.license_expiry).getTime();
      } else if (sortField === 'score') {
        comparison = a.safety_score - b.safety_score;
      } else if (sortField === 'status') {
        comparison = a.status.localeCompare(b.status);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  // Stats calculation
  const totalCount = allDrivers.length;
  const availableCount = allDrivers.filter((d) => d.status === 'Available').length;
  const suspendedCount = allDrivers.filter((d) => d.status === 'Suspended').length;
  const expiredCount = allDrivers.filter((d) => new Date(d.license_expiry) < new Date()).length;

  return (
    <div className="space-y-8 px-4 sm:px-6 lg:px-8 text-slate-800 dark:text-slate-100">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">Driver Registry</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Track licenses, safety compliance, and status of all operators.</p>
        </div>
        {isFleetManager && (
          <button
            onClick={() => {
              reset();
              setFormError(null);
              setIsDrawerOpen(true);
            }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-5 rounded-lg transition shadow-lg shadow-blue-500/20 text-sm cursor-pointer"
          >
            <span>+</span> Register Driver
          </button>
        )}
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 p-5 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Registered Operators</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{isLoading ? '...' : totalCount}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 p-5 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Active & Available</p>
          <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">{isLoading ? '...' : availableCount}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 p-5 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Suspended</p>
          <p className="text-3xl font-bold text-rose-600 dark:text-rose-450 mt-2">{isLoading ? '...' : suspendedCount}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 p-5 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Expired Licenses</p>
          <p className={`text-3xl font-bold mt-2 ${expiredCount > 0 ? 'text-amber-500' : 'text-slate-400 dark:text-slate-500'}`}>
            {isLoading ? '...' : expiredCount}
          </p>
        </div>
      </div>

      {/* Filter and Content Card */}
      <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 justify-between items-center pb-6 border-b border-gray-100 dark:border-slate-800">
          <div className="w-full md:w-auto flex flex-grow max-w-md">
            <input
              type="text"
              placeholder="Search by name, phone, license..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg py-2 px-3 text-sm dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-wrap gap-4 w-full md:w-auto items-center justify-end">
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-350 cursor-pointer">
              <input
                type="checkbox"
                checked={expiredFilter === true}
                onChange={(e) => setExpiredFilter(e.target.checked ? true : undefined)}
                className="w-4 h-4 rounded bg-gray-50 dark:bg-slate-950 border-gray-200 dark:border-slate-800 text-blue-500 focus:ring-blue-500"
              />
              <span>Expired Licenses Only</span>
            </label>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white dark:bg-slate-950 border border-gray-200 dark:border-slate-800 dark:text-slate-300 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="Available">Available</option>
              <option value="OnTrip">On Trip</option>
              <option value="OffDuty">Off Duty</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
        </div>

        {/* Query Error State */}
        {queryError && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-lg text-sm text-center mt-6">
            Failed to load drivers: {(queryError as any).message || 'Server error'}
          </div>
        )}

        {/* Drivers Table */}
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 text-sm">Loading driver records...</div>
        ) : filteredDrivers.length === 0 ? (
          <div className="py-20 text-center text-slate-500 text-sm">No drivers found matching filters.</div>
        ) : (
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <th onClick={() => handleSort('name')} className="py-4 px-3 cursor-pointer hover:text-slate-700 dark:hover:text-white">
                    Driver Details {sortField === 'name' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  <th className="py-4 px-3">License Info</th>
                  <th onClick={() => handleSort('expiry')} className="py-4 px-3 cursor-pointer hover:text-slate-700 dark:hover:text-white">
                    License Expiry {sortField === 'expiry' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  <th onClick={() => handleSort('score')} className="py-4 px-3 cursor-pointer hover:text-slate-700 dark:hover:text-white">
                    Safety Score {sortField === 'score' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  <th onClick={() => handleSort('status')} className="py-4 px-3 cursor-pointer hover:text-slate-700 dark:hover:text-white">
                    Status {sortField === 'status' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  {canManageStatus && <th className="py-4 px-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60 text-sm text-slate-700 dark:text-slate-300">
                {filteredDrivers.map((driver) => {
                  const today = new Date();
                  const expiry = new Date(driver.license_expiry);
                  const isExpired = expiry < today;
                  const daysLeft = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 3600 * 24));
                  
                  return (
                    <tr
                      key={driver.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-850/30 transition cursor-pointer"
                      onClick={() => setSelectedDriver(driver)}
                    >
                      <td className="py-4 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">{driver.name}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{driver.contact_number}</div>
                      </td>
                      <td className="py-4 px-3">
                        <span className="font-mono text-slate-600 dark:text-slate-300">{driver.license_number}</span>
                        <div className="text-xs text-slate-500">{driver.license_category}</div>
                      </td>
                      <td className="py-4 px-3">
                        <span className={`font-semibold ${isExpired ? 'text-red-600 dark:text-red-400' : 'text-slate-750 dark:text-slate-300'}`}>
                          {expiry.toLocaleDateString()}
                        </span>
                        <span className={`block text-[10px] ${isExpired ? 'text-red-500 font-bold' : daysLeft <= 30 ? 'text-amber-500 font-bold' : 'text-slate-400 dark:text-slate-500'}`}>
                          {isExpired ? 'Expired!' : daysLeft <= 30 ? `Expiring soon (${daysLeft}d)` : `${daysLeft} days left`}
                        </span>
                      </td>
                      <td className="py-4 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-gray-150 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                driver.safety_score >= 90
                                  ? 'bg-emerald-500'
                                  : driver.safety_score >= 75
                                  ? 'bg-blue-505'
                                  : 'bg-red-500'
                              }`}
                              style={{ width: `${driver.safety_score}%` }}
                            ></div>
                          </div>
                          <span className="font-bold text-xs">{driver.safety_score}</span>
                        </div>
                      </td>
                      <td className="py-4 px-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            driver.status === 'Available'
                              ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30'
                              : driver.status === 'OnTrip'
                              ? 'bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30'
                              : driver.status === 'OffDuty'
                              ? 'bg-slate-100 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700/30'
                              : 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/30'
                          }`}
                        >
                          {driver.status}
                        </span>
                      </td>
                      {canManageStatus && (
                        <td className="py-4 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={driver.status}
                            onChange={(e) => handleStatusChange(driver.id, e.target.value as DriverStatus)}
                            className="bg-white dark:bg-slate-950 border border-gray-200 dark:border-slate-850 dark:text-slate-300 text-xs rounded py-1 px-2 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                          >
                            <option value="Available">Set Available</option>
                            <option value="OnTrip">Set On Trip</option>
                            <option value="OffDuty">Set Off Duty</option>
                            <option value="Suspended">Set Suspended</option>
                          </select>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Driver Detail Slide-Over Modal */}
      {selectedDriver && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-gray-250 dark:border-slate-800 p-6 flex flex-col justify-between shadow-2xl overflow-y-auto text-slate-800 dark:text-slate-100">
            <div>
              <div className="flex justify-between items-center pb-4 border-b border-gray-150 dark:border-slate-800">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Operator Profile</h3>
                <button
                  onClick={() => setSelectedDriver(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition text-lg font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="mt-6 space-y-6">
                {/* Driver Avatar & Name */}
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 text-2xl font-bold">
                    {selectedDriver.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-gray-900 dark:text-white">{selectedDriver.name}</h4>
                    <p className="text-sm text-slate-500">{selectedDriver.contact_number}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-y border-gray-100 dark:border-slate-800 py-4">
                  <div>
                    <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">License Type</span>
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{selectedDriver.license_category}</span>
                  </div>
                  <div>
                    <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">License Number</span>
                    <span className="text-sm font-mono font-bold text-slate-700 dark:text-slate-200">{selectedDriver.license_number}</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Safety Rating</span>
                    <div className="flex items-center gap-3">
                      <span className={`text-2xl font-black ${
                        selectedDriver.safety_score >= 80 ? 'text-emerald-500' : selectedDriver.safety_score >= 60 ? 'text-amber-500' : 'text-red-500'
                      }`}>
                        {selectedDriver.safety_score}/100
                      </span>
                      <span className="text-xs text-slate-500">
                        {selectedDriver.safety_score >= 90 ? 'Excellent Rating' : selectedDriver.safety_score >= 75 ? 'Good Standing' : 'Needs Correction'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">License Expiry</span>
                    <div className="p-3 bg-gray-50 dark:bg-slate-950 border border-gray-150 dark:border-slate-850 rounded-xl flex items-center justify-between">
                      <div>
                        <span className="text-sm font-bold block">{new Date(selectedDriver.license_expiry).toLocaleDateString()}</span>
                        <span className="text-xs text-slate-500">
                          {new Date(selectedDriver.license_expiry) < today ? 'Expired' : 'Valid Document'}
                        </span>
                      </div>
                      <button
                        onClick={() => reminderMutation.mutate(selectedDriver.id)}
                        disabled={reminderMutation.isPending}
                        className="px-3 py-1.5 text-xs font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer disabled:opacity-50"
                      >
                        📧 Send Alert
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Current Status</span>
                    {canManageStatus ? (
                      <select
                        value={selectedDriver.status}
                        onChange={(e) => handleStatusChange(selectedDriver.id, e.target.value as DriverStatus)}
                        className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-slate-350 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                      >
                        <option value="Available">Available</option>
                        <option value="OnTrip">On Trip</option>
                        <option value="OffDuty">Off Duty</option>
                        <option value="Suspended">Suspended</option>
                      </select>
                    ) : (
                      <span className="inline-flex px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800">
                        {selectedDriver.status}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-gray-150 dark:border-slate-800 mt-6">
              <button
                onClick={() => setSelectedDriver(null)}
                className="w-full bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2.5 px-4 rounded-lg transition text-sm cursor-pointer"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Register New Driver Drawer/Modal */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-gray-250 dark:border-slate-800 p-6 flex flex-col justify-between shadow-2xl overflow-y-auto text-slate-800 dark:text-slate-100">
            <div>
              <div className="flex justify-between items-center pb-4 border-b border-gray-150 dark:border-slate-800">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Register New Operator</h3>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition text-lg font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {formError && (
                <div className="bg-rose-500/10 border border-rose-500/30 text-rose-450 p-3 rounded-lg text-xs text-center mt-4">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-6">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Driver Full Name
                  </label>
                  <input
                    type="text"
                    {...register('name', { required: 'Name is required' })}
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. Alex Johnson"
                  />
                  {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    License Number
                  </label>
                  <input
                    type="text"
                    {...register('license_number', { required: 'License number is required' })}
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. DL-100203"
                  />
                  {errors.license_number && (
                    <p className="mt-1 text-xs text-red-550">{errors.license_number.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    License Category
                  </label>
                  <input
                    type="text"
                    {...register('license_category', { required: 'License category is required' })}
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. Class A Heavy"
                  />
                  {errors.license_category && (
                    <p className="mt-1 text-xs text-red-550">{errors.license_category.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    License Expiry Date
                  </label>
                  <input
                    type="date"
                    {...register('license_expiry', { required: 'License expiry date is required' })}
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  {errors.license_expiry && (
                    <p className="mt-1 text-xs text-red-550">{errors.license_expiry.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Contact Phone Number
                  </label>
                  <input
                    type="text"
                    {...register('contact_number', { required: 'Contact number is required' })}
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. +91 98765 43210"
                  />
                  {errors.contact_number && (
                    <p className="mt-1 text-xs text-red-555">{errors.contact_number.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Safety Score (0-100)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      {...register('safety_score', { valueAsNumber: true })}
                      className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    {errors.safety_score && (
                      <p className="mt-1 text-xs text-red-550">{errors.safety_score.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Initial Status
                    </label>
                    <select
                      {...register('status')}
                      className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="Available">Available</option>
                      <option value="OnTrip">On Trip</option>
                      <option value="OffDuty">Off Duty</option>
                      <option value="Suspended">Suspended</option>
                    </select>
                  </div>
                </div>
              </form>
            </div>

            <div className="pt-6 border-t border-gray-150 dark:border-slate-800 flex gap-4 mt-6">
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="flex-1 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2.5 px-4 rounded-lg transition text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit(onSubmit)}
                disabled={createMutation.isPending}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-lg transition disabled:opacity-50 text-sm cursor-pointer"
              >
                {createMutation.isPending ? 'Registering...' : 'Register'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
