import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { vehicleCreateSchema } from 'shared';
import type { VehicleCreateInput, VehicleStatus } from 'shared';
import { getVehicles, createVehicle, updateVehicle } from '../api/vehicles.js';
import { getToken, getCurrentUser } from '../api/auth.js';
import { useToast } from '../components/Toast.js';

interface Vehicle {
  id: string;
  registration_number: string;
  name: string;
  type: string;
  max_load_capacity: number;
  odometer: number;
  acquisition_cost: number;
  status: VehicleStatus;
  region: string;
  createdAt: string;
  updatedAt: string;
}

export default function VehiclesPage() {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  // Route guarding
  const token = getToken();
  const currentUser = getCurrentUser();

  // Filters and search state
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortField, setSortField] = useState<'name' | 'odometer' | 'capacity' | 'status'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Register vehicle modal/drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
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
      success('Vehicle registered successfully');
    },
    onError: (err: any) => {
      setFormError(err.message || 'Failed to register vehicle. Make sure the registration number is unique.');
      toastError(err.message || 'Failed to register vehicle');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<VehicleCreateInput> }) => updateVehicle(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      setIsDrawerOpen(false);
      setEditingVehicle(null);
      reset();
      setFormError(null);
      success('Vehicle details updated');
    },
    onError: (err: any) => {
      setFormError(err.message || 'Failed to update vehicle.');
      toastError(err.message || 'Failed to update vehicle');
    },
  });

  const isFleetManager = currentUser?.role === 'fleet_manager';

  const onSubmit = (data: VehicleCreateInput) => {
    setFormError(null);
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

    if (editingVehicle) {
      updateMutation.mutate({ id: editingVehicle.id, data: parsed.data });
    } else {
      createMutation.mutate(parsed.data);
    }
  };

  const handleStatusChange = (id: string, newStatus: VehicleStatus) => {
    if (newStatus === 'Retired') {
      const confirm = window.confirm('Are you sure you want to retire this vehicle? Retired vehicles cannot be assigned to future trips.');
      if (!confirm) return;
    }
    updateMutation.mutate({ id, data: { status: newStatus } });
  };

  const handleSort = (field: 'name' | 'odometer' | 'capacity' | 'status') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const handleExportCSV = () => {
    const headers = ['ID', 'Registration Number', 'Name', 'Type', 'Odometer', 'Max Load Capacity (kg)', 'Acquisition Cost (₹)', 'Status', 'Region'];
    const rows = vehicles.map((v) => [
      v.id,
      v.registration_number,
      v.name,
      v.type,
      v.odometer,
      v.max_load_capacity,
      v.acquisition_cost,
      v.status,
      v.region || 'North',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + 
      [headers.join(','), ...rows.map((r) => r.map((val) => `"${val}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `fleet-vehicles-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    success('Vehicles list CSV exported');
  };

  const filteredVehicles = vehicles
    .filter((vehicle) => {
      const matchSearch =
        vehicle.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        vehicle.registration_number.toLowerCase().includes(searchTerm.toLowerCase());
      return matchSearch;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (sortField === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortField === 'odometer') {
        comparison = a.odometer - b.odometer;
      } else if (sortField === 'capacity') {
        comparison = a.max_load_capacity - b.max_load_capacity;
      } else if (sortField === 'status') {
        comparison = a.status.localeCompare(b.status);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  // Stats calculation
  const totalCount = vehicles.length;
  const availableCount = vehicles.filter((v) => v.status === 'Available').length;
  const onTripCount = vehicles.filter((v) => v.status === 'OnTrip').length;
  const inShopCount = vehicles.filter((v) => v.status === 'InShop').length;

  return (
    <div className="space-y-8 px-4 sm:px-6 lg:px-8 text-slate-800 dark:text-slate-100">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">Fleet Vehicles</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Monitor status, load capacities, and register new vehicles.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 bg-slate-150 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2 px-4 rounded-lg transition text-sm cursor-pointer"
          >
            Export CSV
          </button>
          {isFleetManager && (
            <button
              onClick={() => {
                setEditingVehicle(null);
                reset({
                  registration_number: '',
                  name: '',
                  type: '',
                  max_load_capacity: 1000,
                  odometer: 0,
                  acquisition_cost: 20000,
                  status: 'Available',
                  region: 'North',
                });
                setFormError(null);
                setIsDrawerOpen(true);
              }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-5 rounded-lg transition shadow-lg shadow-blue-500/20 text-sm cursor-pointer"
            >
              <span>+</span> Register Vehicle
            </button>
          )}
        </div>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 p-5 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Total Fleet</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{isLoading ? '...' : totalCount}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 p-5 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Available</p>
          <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">{isLoading ? '...' : availableCount}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 p-5 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">On Trip</p>
          <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-2">{isLoading ? '...' : onTripCount}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 p-5 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">In Shop</p>
          <p className="text-3xl font-bold text-amber-600 dark:text-amber-400 mt-2">{isLoading ? '...' : inShopCount}</p>
        </div>
      </div>

      {/* Filter and Content Card */}
      <div className="bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center pb-6 border-b border-gray-100 dark:border-slate-800">
          <div className="w-full sm:w-auto flex flex-grow max-w-md">
            <input
              type="text"
              placeholder="Search by name, registration..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg py-2 px-3 text-sm dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-wrap gap-3 w-full sm:w-auto justify-end">
            <input
              type="text"
              placeholder="Filter by type (e.g., Van, Truck)"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-white dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg py-2 px-3 text-sm dark:text-white placeholder-slate-450 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white dark:bg-slate-950 border border-gray-200 dark:border-slate-800 dark:text-slate-300 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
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

        {/* Vehicles Table */}
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 text-sm">Loading fleet registry...</div>
        ) : filteredVehicles.length === 0 ? (
          <div className="py-20 text-center text-slate-500 text-sm">No vehicles found matching filters.</div>
        ) : (
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <th onClick={() => handleSort('name')} className="py-4 px-3 cursor-pointer hover:text-slate-700 dark:hover:text-white">
                    Vehicle Details {sortField === 'name' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  <th className="py-4 px-3">Type</th>
                  <th className="py-4 px-3">Region</th>
                  <th onClick={() => handleSort('capacity')} className="py-4 px-3 cursor-pointer hover:text-slate-700 dark:hover:text-white">
                    Max Load Capacity {sortField === 'capacity' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  <th onClick={() => handleSort('odometer')} className="py-4 px-3 cursor-pointer hover:text-slate-700 dark:hover:text-white">
                    Odometer {sortField === 'odometer' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  <th onClick={() => handleSort('status')} className="py-4 px-3 cursor-pointer hover:text-slate-700 dark:hover:text-white">
                    Status {sortField === 'status' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  {isFleetManager && <th className="py-4 px-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60 text-sm text-slate-700 dark:text-slate-350">
                {filteredVehicles.map((vehicle) => (
                  <tr key={vehicle.id} className="hover:bg-slate-50 dark:hover:bg-slate-850/30 transition">
                    <td className="py-4 px-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{vehicle.name}</div>
                      <div className="text-xs text-slate-400 font-mono mt-0.5">{vehicle.registration_number}</div>
                    </td>
                    <td className="py-4 px-3 text-slate-500 dark:text-slate-400">{vehicle.type}</td>
                    <td className="py-4 px-3 text-slate-500 dark:text-slate-400 font-medium">{vehicle.region || 'North'}</td>
                    <td className="py-4 px-3 font-semibold text-slate-800 dark:text-slate-200">{vehicle.max_load_capacity.toLocaleString()} kg</td>
                    <td className="py-4 px-3 text-slate-500 dark:text-slate-400">{vehicle.odometer.toLocaleString()} km</td>
                    <td className="py-4 px-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          vehicle.status === 'Available'
                            ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30'
                            : vehicle.status === 'OnTrip'
                            ? 'bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30'
                            : vehicle.status === 'InShop'
                            ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30'
                            : 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/30'
                        }`}
                      >
                        {vehicle.status}
                      </span>
                    </td>
                    {isFleetManager && (
                      <td className="py-4 px-3 text-right flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => {
                            setEditingVehicle(vehicle);
                            reset({
                              registration_number: vehicle.registration_number,
                              name: vehicle.name,
                              type: vehicle.type,
                              max_load_capacity: vehicle.max_load_capacity,
                              odometer: vehicle.odometer,
                              acquisition_cost: vehicle.acquisition_cost,
                              status: vehicle.status,
                              region: vehicle.region || 'North',
                            });
                            setFormError(null);
                            setIsDrawerOpen(true);
                          }}
                          className="text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-blue-600 dark:text-blue-400 font-bold py-1.5 px-3 rounded border border-gray-200 dark:border-slate-700 transition cursor-pointer"
                        >
                          Edit
                        </button>
                        <select
                          value={vehicle.status}
                          onChange={(e) => handleStatusChange(vehicle.id, e.target.value as VehicleStatus)}
                          className="bg-white dark:bg-slate-950 border border-gray-200 dark:border-slate-850 dark:text-slate-300 text-xs rounded py-1 px-2 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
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

      {/* Register / Edit Vehicle Drawer/Modal */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-gray-250 dark:border-slate-800 p-6 flex flex-col justify-between shadow-2xl overflow-y-auto text-slate-800 dark:text-slate-100">
            <div>
              <div className="flex justify-between items-center pb-4 border-b border-gray-150 dark:border-slate-800">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {editingVehicle ? 'Edit Vehicle Info' : 'Register New Vehicle'}
                </h3>
                <button
                  onClick={() => {
                    setIsDrawerOpen(false);
                    setEditingVehicle(null);
                  }}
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
                    Registration Number (Unique)
                  </label>
                  <input
                    type="text"
                    disabled={!!editingVehicle}
                    {...register('registration_number', { required: 'Registration number is required' })}
                    className="w-full bg-gray-50 dark:bg-slate-955 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-60"
                    placeholder="e.g. AB-123-CD"
                  />
                  {errors.registration_number && (
                    <p className="mt-1 text-xs text-red-500">{errors.registration_number.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Vehicle Display Name
                  </label>
                  <input
                    type="text"
                    {...register('name', { required: 'Name is required' })}
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. Delivery Van Alpha"
                  />
                  {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Vehicle Type
                  </label>
                  <input
                    type="text"
                    {...register('type', { required: 'Type is required' })}
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="e.g. Van, Heavy Truck, flatbed"
                  />
                  {errors.type && <p className="mt-1 text-xs text-red-500">{errors.type.message}</p>}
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
                      className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    {errors.max_load_capacity && (
                      <p className="mt-1 text-xs text-red-500">{errors.max_load_capacity.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Odometer (km)
                    </label>
                    <input
                      type="number"
                      step="any"
                      {...register('odometer', { valueAsNumber: true })}
                      className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    {errors.odometer && (
                      <p className="mt-1 text-xs text-red-500">{errors.odometer.message}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Acquisition Cost (₹)
                  </label>
                  <input
                    type="number"
                    step="any"
                    {...register('acquisition_cost', { valueAsNumber: true })}
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  {errors.acquisition_cost && (
                    <p className="mt-1 text-xs text-red-550">{errors.acquisition_cost.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Region
                  </label>
                  <select
                    {...register('region')}
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-slate-405 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="North">North</option>
                    <option value="South">South</option>
                    <option value="East">East</option>
                    <option value="West">West</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    {...register('status')}
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm dark:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="Available">Available</option>
                    <option value="OnTrip">On Trip</option>
                    <option value="InShop">In Shop</option>
                    <option value="Retired">Retired</option>
                  </select>
                </div>
              </form>
            </div>

            <div className="pt-6 border-t border-gray-150 dark:border-slate-800 flex gap-4 mt-6">
              <button
                onClick={() => {
                  setIsDrawerOpen(false);
                  setEditingVehicle(null);
                }}
                className="flex-1 bg-gray-105 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2.5 px-4 rounded-lg transition text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit(onSubmit)}
                disabled={createMutation.isPending || updateMutation.isPending}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-lg transition disabled:opacity-50 text-sm cursor-pointer"
              >
                {createMutation.isPending || updateMutation.isPending ? 'Saving...' : editingVehicle ? 'Update' : 'Register'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
