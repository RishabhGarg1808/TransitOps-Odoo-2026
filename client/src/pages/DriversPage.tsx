import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { driverCreateSchema } from 'shared';
import type { DriverCreateInput, DriverStatus } from 'shared';
import { getDrivers, createDriver, updateDriver } from '../api/drivers.js';
import { getToken, getCurrentUser } from '../api/auth.js';

export default function DriversPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Route guarding
  const token = getToken();
  const currentUser = getCurrentUser();

  // Filters state
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [expiredFilter, setExpiredFilter] = useState<boolean | undefined>(undefined);

  // Register driver modal/drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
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
    },
    onError: (err: any) => {
      setFormError(err.message || 'Failed to register driver.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<DriverCreateInput> }) => updateDriver(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      queryClient.invalidateQueries({ queryKey: ['drivers-stats'] });
    },
    onError: (err: any) => {
      alert(err.message || 'Failed to update driver.');
    },
  });

  if (!token || !currentUser) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] bg-slate-900/40 border border-slate-800 rounded-2xl p-8 max-w-md mx-auto text-center mt-12 shadow-xl backdrop-blur-md">
        <h3 className="text-xl font-bold text-white mb-2">Access Denied</h3>
        <p className="text-slate-400 mb-6 text-sm">Please log in to manage drivers.</p>
        <button
          onClick={() => navigate('/login')}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-6 rounded-lg transition"
        >
          Go to Login
        </button>
      </div>
    );
  }

  const isFleetManager = currentUser.role === 'fleet_manager';

  const onSubmit = (data: DriverCreateInput) => {
    setFormError(null);
    // Parse using Zod schema to ensure correct types (license_expiry as Date)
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

  // Stats calculation
  const totalCount = allDrivers.length;
  const availableCount = allDrivers.filter((d) => d.status === 'Available').length;
  const suspendedCount = allDrivers.filter((d) => d.status === 'Suspended').length;
  const expiredCount = allDrivers.filter((d) => new Date(d.license_expiry) < new Date()).length;

  return (
    <div className="space-y-8 px-4 sm:px-6 lg:px-8 text-slate-100">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Driver Registry</h1>
          <p className="text-sm text-slate-400 mt-1">Track licenses, safety compliance, and status of all operators.</p>
        </div>
        {isFleetManager && (
          <button
            onClick={() => {
              reset();
              setFormError(null);
              setIsDrawerOpen(true);
            }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-5 rounded-lg transition shadow-lg shadow-blue-500/20 text-sm"
          >
            <span>+</span> Register Driver
          </button>
        )}
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-xl backdrop-blur-sm">
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Registered Operators</p>
          <p className="text-3xl font-bold text-white mt-2">{isLoading ? '...' : totalCount}</p>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-xl backdrop-blur-sm">
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Active & Available</p>
          <p className="text-3xl font-bold text-emerald-400 mt-2">{isLoading ? '...' : availableCount}</p>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-xl backdrop-blur-sm">
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Suspended</p>
          <p className="text-3xl font-bold text-red-400 mt-2">{isLoading ? '...' : suspendedCount}</p>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-xl backdrop-blur-sm">
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Expired Licenses</p>
          <p className={`text-3xl font-bold mt-2 ${expiredCount > 0 ? 'text-amber-500 animate-pulse' : 'text-slate-400'}`}>
            {isLoading ? '...' : expiredCount}
          </p>
        </div>
      </div>

      {/* Filter and Content Card */}
      <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-md">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center pb-6 border-b border-slate-800/80">
          <h2 className="text-lg font-bold text-white self-start">Active Registry</h2>
          <div className="flex flex-wrap gap-4 w-full sm:w-auto items-center">
            {/* Expired Filter Toggle */}
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={expiredFilter === true}
                onChange={(e) => setExpiredFilter(e.target.checked ? true : undefined)}
                className="w-4 h-4 rounded bg-slate-950 border-slate-800 text-blue-500 focus:ring-blue-500"
              />
              <span>Expired Licenses Only</span>
            </label>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
        ) : drivers.length === 0 ? (
          <div className="py-20 text-center text-slate-500 text-sm">No drivers found matching filters.</div>
        ) : (
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-4 px-3">Driver Details</th>
                  <th className="py-4 px-3">License Info</th>
                  <th className="py-4 px-3">License Expiry</th>
                  <th className="py-4 px-3">Safety Score</th>
                  <th className="py-4 px-3">Status</th>
                  {isFleetManager && <th className="py-4 px-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm text-slate-300">
                {drivers.map((driver) => {
                  const isExpired = new Date(driver.license_expiry) < new Date();
                  return (
                    <tr key={driver.id} className="hover:bg-slate-850/30 transition">
                      <td className="py-4 px-3">
                        <div className="font-semibold text-white">{driver.name}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{driver.contact_number}</div>
                      </td>
                      <td className="py-4 px-3">
                        <span className="font-mono text-slate-200">{driver.license_number}</span>
                        <div className="text-xs text-slate-500">{driver.license_category}</div>
                      </td>
                      <td className="py-4 px-3">
                        <span className={`font-medium ${isExpired ? 'text-red-400 font-bold' : 'text-slate-300'}`}>
                          {new Date(driver.license_expiry).toLocaleDateString()}
                        </span>
                        {isExpired && (
                          <span className="block text-[10px] text-red-500 font-semibold uppercase mt-0.5">
                            Expired!
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                driver.safety_score >= 90
                                  ? 'bg-emerald-500'
                                  : driver.safety_score >= 75
                                  ? 'bg-blue-500'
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
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            driver.status === 'Available'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : driver.status === 'OnTrip'
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                              : driver.status === 'OffDuty'
                              ? 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                              : 'bg-red-500/10 text-red-400 border border-red-500/20'
                          }`}
                        >
                          {driver.status}
                        </span>
                      </td>
                      {isFleetManager && (
                        <td className="py-4 px-3 text-right">
                          <select
                            value={driver.status}
                            onChange={(e) => handleStatusChange(driver.id, e.target.value as DriverStatus)}
                            className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded py-1 px-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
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

      {/* Register New Driver Drawer/Modal */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 p-6 flex flex-col justify-between shadow-2xl overflow-y-auto text-slate-100">
            <div>
              <div className="flex justify-between items-center pb-4 border-b border-slate-800">
                <h3 className="text-xl font-bold text-white">Register New Driver</h3>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="text-slate-400 hover:text-white transition text-lg font-bold"
                >
                  ✕
                </button>
              </div>

              {formError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg text-xs text-center mt-4">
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
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. Alex Johnson"
                  />
                  {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    License Number
                  </label>
                  <input
                    type="text"
                    {...register('license_number', { required: 'License number is required' })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. DL-100203"
                  />
                  {errors.license_number && (
                    <p className="mt-1 text-xs text-red-400">{errors.license_number.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    License Category
                  </label>
                  <input
                    type="text"
                    {...register('license_category', { required: 'License category is required' })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. Class A Heavy"
                  />
                  {errors.license_category && (
                    <p className="mt-1 text-xs text-red-400">{errors.license_category.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    License Expiry Date
                  </label>
                  <input
                    type="date"
                    {...register('license_expiry', { required: 'License expiry date is required' })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  {errors.license_expiry && (
                    <p className="mt-1 text-xs text-red-400">{errors.license_expiry.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Contact Phone Number
                  </label>
                  <input
                    type="text"
                    {...register('contact_number', { required: 'Contact number is required' })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. +1 (555) 123-4567"
                  />
                  {errors.contact_number && (
                    <p className="mt-1 text-xs text-red-400">{errors.contact_number.message}</p>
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
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    {errors.safety_score && (
                      <p className="mt-1 text-xs text-red-400">{errors.safety_score.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Initial Status
                    </label>
                    <select
                      {...register('status')}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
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

            <div className="pt-6 border-t border-slate-800 flex gap-4 mt-6">
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="flex-1 bg-slate-850 hover:bg-slate-800 text-white font-semibold py-2.5 px-4 rounded-lg transition text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit(onSubmit)}
                disabled={createMutation.isPending}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-lg transition disabled:opacity-50 text-sm"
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
