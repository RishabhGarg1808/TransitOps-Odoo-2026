import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { vehicleCreateSchema } from 'shared';
import type { VehicleCreateInput, VehicleStatus } from 'shared';
import { getVehicles, createVehicle, updateVehicle } from '../api/vehicles.js';
import { getToken, getCurrentUser } from '../api/auth.js';

export default function VehiclesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Route guarding
  const token = getToken();
  const currentUser = getCurrentUser();

  // Filters state
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');

  // Register vehicle modal/drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // React Hook Form
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<VehicleCreateInput>({
    defaultValues: {
      registration_number: '',
      name: '',
      type: '',
      max_load_capacity: 1000,
      odometer: 0,
      acquisition_cost: 20000,
      status: 'Available',
      region: 'North',
    },
  });

  // Queries
  const { data: vehicles = [], isLoading, error: queryError } = useQuery({
    queryKey: ['vehicles', statusFilter, typeFilter],
    queryFn: () => getVehicles({ status: statusFilter || undefined, type: typeFilter || undefined }),
    enabled: !!token,
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: createVehicle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      setIsDrawerOpen(false);
      reset();
      setFormError(null);
    },
    onError: (err: any) => {
      setFormError(err.message || 'Failed to register vehicle. Make sure the registration number is unique.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<VehicleCreateInput> }) => updateVehicle(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
    },
    onError: (err: any) => {
      alert(err.message || 'Failed to update vehicle.');
    },
  });

  if (!token || !currentUser) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] bg-slate-900/40 border border-slate-800 rounded-2xl p-8 max-w-md mx-auto text-center mt-12 shadow-xl backdrop-blur-md">
        <h3 className="text-xl font-bold text-white mb-2">Access Denied</h3>
        <p className="text-slate-400 mb-6 text-sm">Please log in to manage vehicles.</p>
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

  const onSubmit = (data: VehicleCreateInput) => {
    setFormError(null);
    // Parse using Zod schema to ensure correct types
    const parsed = vehicleCreateSchema.safeParse({
      ...data,
      max_load_capacity: Number(data.max_load_capacity),
      odometer: Number(data.odometer),
      acquisition_cost: Number(data.acquisition_cost),
    });

    if (!parsed.success) {
      setFormError(parsed.error.errors[0]?.message || 'Invalid input data');
      return;
    }

    createMutation.mutate(parsed.data);
  };

  const handleStatusChange = (id: string, newStatus: VehicleStatus) => {
    updateMutation.mutate({ id, data: { status: newStatus } });
  };

  // Stats calculation
  const totalCount = vehicles.length;
  const availableCount = vehicles.filter((v) => v.status === 'Available').length;
  const onTripCount = vehicles.filter((v) => v.status === 'OnTrip').length;
  const inShopCount = vehicles.filter((v) => v.status === 'InShop').length;

  return (
    <div className="space-y-8 px-4 sm:px-6 lg:px-8 text-slate-100">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Fleet Vehicles</h1>
          <p className="text-sm text-slate-400 mt-1">Monitor status, load capacities, and register new vehicles.</p>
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
            <span>+</span> Register Vehicle
          </button>
        )}
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-xl backdrop-blur-sm">
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Total Fleet</p>
          <p className="text-3xl font-bold text-white mt-2">{isLoading ? '...' : totalCount}</p>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-xl backdrop-blur-sm">
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Available</p>
          <p className="text-3xl font-bold text-emerald-400 mt-2">{isLoading ? '...' : availableCount}</p>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-xl backdrop-blur-sm">
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">On Trip</p>
          <p className="text-3xl font-bold text-blue-400 mt-2">{isLoading ? '...' : onTripCount}</p>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-xl backdrop-blur-sm">
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">In Shop</p>
          <p className="text-3xl font-bold text-amber-400 mt-2">{isLoading ? '...' : inShopCount}</p>
        </div>
      </div>

      {/* Filter and Content Card */}
      <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 shadow-xl backdrop-blur-md">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center pb-6 border-b border-slate-800/80">
          <h2 className="text-lg font-bold text-white self-start">Vehicle Inventory</h2>
          <div className="flex flex-wrap gap-3 w-full sm:w-auto">
            <input
              type="text"
              placeholder="Filter by type (e.g., Van, Truck)"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="flex-grow sm:flex-grow-0 bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="Available">Available</option>
              <option value="OnTrip">On Trip</option>
              <option value="InShop">In Shop</option>
              <option value="Retired">Retired</option>
            </select>
          </div>
        </div>

        {/* Query Error State */}
        {queryError && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-lg text-sm text-center mt-6">
            Failed to load vehicles: {(queryError as any).message || 'Server error'}
          </div>
        )}

        {/* Vehicles Table / Grid */}
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 text-sm">Loading fleet registry...</div>
        ) : vehicles.length === 0 ? (
          <div className="py-20 text-center text-slate-500 text-sm">No vehicles found matching filters.</div>
        ) : (
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-4 px-3">Vehicle Details</th>
                  <th className="py-4 px-3">Type</th>
                  <th className="py-4 px-3">Region</th>
                  <th className="py-4 px-3">Max Load Capacity</th>
                  <th className="py-4 px-3">Odometer</th>
                  <th className="py-4 px-3">Status</th>
                  {isFleetManager && <th className="py-4 px-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm text-slate-300">
                {vehicles.map((vehicle) => (
                  <tr key={vehicle.id} className="hover:bg-slate-850/30 transition">
                    <td className="py-4 px-3">
                      <div className="font-semibold text-white">{vehicle.name}</div>
                      <div className="text-xs text-slate-400 font-mono mt-0.5">{vehicle.registration_number}</div>
                    </td>
                    <td className="py-4 px-3 text-slate-400">{vehicle.type}</td>
                    <td className="py-4 px-3 text-slate-400 font-medium">{vehicle.region || 'North'}</td>
                    <td className="py-4 px-3 font-medium text-slate-200">{vehicle.max_load_capacity.toLocaleString()} kg</td>
                    <td className="py-4 px-3 text-slate-400">{vehicle.odometer.toLocaleString()} km</td>
                    <td className="py-4 px-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          vehicle.status === 'Available'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : vehicle.status === 'OnTrip'
                            ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            : vehicle.status === 'InShop'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                        }`}
                      >
                        {vehicle.status}
                      </span>
                    </td>
                    {isFleetManager && (
                      <td className="py-4 px-3 text-right">
                        <select
                          value={vehicle.status}
                          onChange={(e) => handleStatusChange(vehicle.id, e.target.value as VehicleStatus)}
                          className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded py-1 px-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="Available">Set Available</option>
                          <option value="OnTrip">Set On Trip</option>
                          <option value="InShop">Set In Shop</option>
                          <option value="Retired">Set Retired</option>
                        </select>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Register New Vehicle Drawer/Modal */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 p-6 flex flex-col justify-between shadow-2xl overflow-y-auto text-slate-100">
            <div>
              <div className="flex justify-between items-center pb-4 border-b border-slate-800">
                <h3 className="text-xl font-bold text-white">Register New Vehicle</h3>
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
                    Registration Number (Unique)
                  </label>
                  <input
                    type="text"
                    {...register('registration_number', { required: 'Registration number is required' })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. AB-123-CD"
                  />
                  {errors.registration_number && (
                    <p className="mt-1 text-xs text-red-400">{errors.registration_number.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Vehicle Display Name
                  </label>
                  <input
                    type="text"
                    {...register('name', { required: 'Name is required' })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. Delivery Van Alpha"
                  />
                  {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Vehicle Type
                  </label>
                  <input
                    type="text"
                    {...register('type', { required: 'Type is required' })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. Van, Heavy Truck, flatbed"
                  />
                  {errors.type && <p className="mt-1 text-xs text-red-400">{errors.type.message}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Max Capacity (kg)
                    </label>
                    <input
                      type="number"
                      step="any"
                      {...register('max_load_capacity', { valueAsNumber: true })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    {errors.max_load_capacity && (
                      <p className="mt-1 text-xs text-red-400">{errors.max_load_capacity.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Initial Odometer (km)
                    </label>
                    <input
                      type="number"
                      step="any"
                      {...register('odometer', { valueAsNumber: true })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    {errors.odometer && (
                      <p className="mt-1 text-xs text-red-400">{errors.odometer.message}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Acquisition Cost ($)
                  </label>
                  <input
                    type="number"
                    step="any"
                    {...register('acquisition_cost', { valueAsNumber: true })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  {errors.acquisition_cost && (
                    <p className="mt-1 text-xs text-red-400">{errors.acquisition_cost.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Region
                  </label>
                  <select
                    {...register('region')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="North">North</option>
                    <option value="South">South</option>
                    <option value="East">East</option>
                    <option value="West">West</option>
                  </select>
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
                    <option value="InShop">In Shop</option>
                    <option value="Retired">Retired</option>
                  </select>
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
