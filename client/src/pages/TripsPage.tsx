import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTrips, getAvailableVehicles, getAvailableDrivers, createTrip, dispatchTrip, completeTrip, cancelTrip } from '../api/trips.js';
import { getCurrentUser } from '../api/auth.js';

export default function TripsPage() {
  const queryClient = useQueryClient();
  const currentUser = getCurrentUser();
  const isDriver = currentUser?.role === 'driver';
  const isSafetyOfficer = currentUser?.role === 'safety_officer';

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [activeCompletionTrip, setActiveCompletionTrip] = useState<any | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    vehicle_id: '',
    driver_id: '',
    source: '',
    destination: '',
    cargo_weight: 0,
    planned_distance: 0,
    revenue: 0,
  });

  const [completeDistance, setCompleteDistance] = useState<Record<string, number>>({});
  const [completeFuelLiters, setCompleteFuelLiters] = useState<Record<string, number>>({});
  const [completeFuelCost, setCompleteFuelCost] = useState<Record<string, number>>({});

  const { data: trips = [], isLoading: loadingTrips } = useQuery({ queryKey: ['trips'], queryFn: getTrips });
  const { data: vehicles = [] } = useQuery({ 
    queryKey: ['available-vehicles'], 
    queryFn: getAvailableVehicles,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
  const { data: drivers = [] } = useQuery({ 
    queryKey: ['available-drivers'], 
    queryFn: getAvailableDrivers,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  // Pre-fill driver_id if user is a driver
  useEffect(() => {
    if (isDriver && currentUser?.driverId && !formData.driver_id) {
      setFormData(prev => ({ ...prev, driver_id: currentUser.driverId || '' }));
    }
  }, [isDriver, currentUser, formData.driver_id]);

  const createMutation = useMutation({
    mutationFn: createTrip,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      queryClient.invalidateQueries({ queryKey: ['available-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['available-drivers'] });
      setShowCreateForm(false);
      setCreateError(null);
      setFormData({
        vehicle_id: '',
        driver_id: isDriver && currentUser?.driverId ? currentUser.driverId : '',
        source: '',
        destination: '',
        cargo_weight: 0,
        planned_distance: 0,
        revenue: 0,
      });
    },
    onError: (err: any) => {
      const msg = typeof err.message === 'string' ? err.message : 'Validation failed. Check cargo weight vs vehicle capacity.';
      setCreateError(msg);
    }
  });

  const dispatchMutation = useMutation({
    mutationFn: dispatchTrip,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      queryClient.invalidateQueries({ queryKey: ['available-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['available-drivers'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
    },
    onError: (err: any) => alert(err.message)
  });

  const completeMutation = useMutation({
    mutationFn: ({ id, distance, fuelLiters, fuelCost }: { id: string, distance: number, fuelLiters?: number, fuelCost?: number }) => 
      completeTrip(id, distance, fuelLiters, fuelCost),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      queryClient.invalidateQueries({ queryKey: ['available-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['available-drivers'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      queryClient.invalidateQueries({ queryKey: ['fuel-logs'] });
      queryClient.invalidateQueries({ queryKey: ['driverFuelLogs'] });
      queryClient.invalidateQueries({ queryKey: ['driverTrips'] });
    },
    onError: (err: any) => alert(err.message)
  });

  const cancelMutation = useMutation({
    mutationFn: cancelTrip,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      queryClient.invalidateQueries({ queryKey: ['available-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['available-drivers'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
    },
    onError: (err: any) => alert(err.message)
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      ...formData,
      cargo_weight: Number(formData.cargo_weight),
      planned_distance: Number(formData.planned_distance),
      revenue: Number(formData.revenue),
    });
  };

  const handleCancel = (id: string) => {
    if (window.confirm("Cancel this trip? Vehicle and driver will return to Available.")) {
      cancelMutation.mutate(id);
    }
  };

  const selectedVehicle = vehicles.find((v: any) => v.id === formData.vehicle_id);

  return (
    <div className="p-6 max-w-7xl mx-auto text-slate-800 dark:text-slate-100">
      <div className="flex justify-between items-center mb-8 border-b border-gray-250 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            {isDriver ? 'My Trips' : 'Trips Management'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isDriver ? 'View your trip logs and dispatch or complete drafts.' : 'Schedule, dispatch, and monitor logistics trips.'}
          </p>
        </div>
        {!isSafetyOfficer && (
          <button 
            onClick={() => { setShowCreateForm(true); setCreateError(null); }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium shadow-sm transition-all active:scale-95 text-sm cursor-pointer"
          >
            + New Trip
          </button>
        )}
      </div>

      {/* Create Trip Drawer (Slide-In Right) */}
      {showCreateForm && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-gray-255 dark:border-slate-800 p-6 flex flex-col justify-between shadow-2xl overflow-y-auto text-slate-800 dark:text-slate-100">
            <div>
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-150 dark:border-slate-800">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">Create New Trip</h3>
                <button 
                  onClick={() => { setShowCreateForm(false); setCreateError(null); }}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {createError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg text-sm text-center mb-6">
                  {createError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Vehicle</label>
                  <select 
                    required
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-250 dark:border-slate-800 rounded-lg p-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                    value={formData.vehicle_id}
                    onChange={e => setFormData({...formData, vehicle_id: e.target.value})}
                  >
                    <option value="">Select an available vehicle...</option>
                    {vehicles.map((v: any) => (
                      <option key={v.id} value={v.id}>{v.registration_number} - {v.name} (Max: {v.max_load_capacity}kg)</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Driver</label>
                  <select 
                    required
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-250 dark:border-slate-800 rounded-lg p-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50 cursor-pointer"
                    value={formData.driver_id}
                    onChange={e => setFormData({...formData, driver_id: e.target.value})}
                    disabled={isDriver}
                  >
                    <option value="">Select an available driver...</option>
                    {drivers.map((d: any) => (
                      <option key={d.id} value={d.id}>{d.name} (License: {d.license_number})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Source</label>
                  <input 
                    required type="text" 
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-250 dark:border-slate-800 rounded-lg p-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={formData.source} onChange={e => setFormData({...formData, source: e.target.value})} 
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Destination</label>
                  <input 
                    required type="text" 
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-250 dark:border-slate-800 rounded-lg p-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={formData.destination} onChange={e => setFormData({...formData, destination: e.target.value})} 
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Cargo Weight (kg)</label>
                  <input 
                    required type="number" min="0" step="0.1"
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-250 dark:border-slate-800 rounded-lg p-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={formData.cargo_weight} onChange={e => setFormData({...formData, cargo_weight: Number(e.target.value)})} 
                  />
                  {selectedVehicle && (
                    <p className={`mt-1.5 text-xs font-semibold ${
                      formData.cargo_weight <= selectedVehicle.max_load_capacity 
                        ? 'text-emerald-500 dark:text-emerald-400' 
                        : 'text-red-500 dark:text-red-400'
                    }`}>
                      {formData.cargo_weight <= selectedVehicle.max_load_capacity 
                        ? `✅ ${formData.cargo_weight} kg ≤ ${selectedVehicle.max_load_capacity} kg — OK` 
                        : `❌ ${formData.cargo_weight} kg > ${selectedVehicle.max_load_capacity} kg — Exceeds capacity!`
                      }
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Planned Distance (km)</label>
                  <input 
                    required type="number" min="0" step="0.1"
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-250 dark:border-slate-800 rounded-lg p-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={formData.planned_distance} onChange={e => setFormData({...formData, planned_distance: Number(e.target.value)})} 
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Revenue (₹)</label>
                  <input 
                    required type="number" min="0" step="0.01"
                    className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-250 dark:border-slate-800 rounded-lg p-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={formData.revenue} onChange={e => setFormData({...formData, revenue: Number(e.target.value)})} 
                  />
                </div>

                <div className="flex gap-3 mt-6 pt-4 border-t border-gray-150 dark:border-slate-800">
                  <button 
                    type="button" 
                    onClick={() => { setShowCreateForm(false); setCreateError(null); }}
                    className="flex-1 bg-gray-105 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 py-2.5 rounded-lg text-sm font-semibold transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={createMutation.isPending} 
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-semibold transition cursor-pointer"
                  >
                    {createMutation.isPending ? 'Creating...' : 'Create Draft'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Search bar + Trips list */}
      <div className="mb-5">
        <div className="relative max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
          </svg>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by source, destination, vehicle, driver…"
            className="w-full pl-9 pr-8 py-2 text-sm rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-sm"
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-slate-500 dark:hover:text-slate-300 transition" aria-label="Clear search">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          )}
        </div>
      </div>
      {/* Trips list */}
      {loadingTrips ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div></div>
      ) : (
        <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
          {trips
            .filter((trip: any) => {
              if (!searchTerm.trim()) return true;
              const term = searchTerm.toLowerCase();
              return (
                trip.source?.toLowerCase().includes(term) ||
                trip.destination?.toLowerCase().includes(term) ||
                trip.vehicle?.registration_number?.toLowerCase().includes(term) ||
                trip.vehicle?.name?.toLowerCase().includes(term) ||
                trip.driver?.name?.toLowerCase().includes(term) ||
                trip.status?.toLowerCase().includes(term)
              );
            })
            .map((trip: any) => (
            <div key={trip.id} className="bg-white dark:bg-slate-900/40 border border-gray-200 dark:border-slate-800 rounded-xl overflow-hidden hover:shadow-lg transition-all backdrop-blur-md">
              <div className="p-5 border-b border-gray-200 dark:border-slate-800/80 bg-gray-50 dark:bg-slate-900/80 flex justify-between items-center">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border
                  ${trip.status === 'Draft' ? 'bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-500/20' : 
                    trip.status === 'Dispatched' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20' :
                    trip.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'}`}>
                  {trip.status}
                </span>
                <div className="text-sm text-slate-500 dark:text-slate-400 font-mono">Trip #{trip.id.substring(0,8)}</div>
              </div>
              
              <div className="p-5 space-y-4">
                <div className="flex justify-between">
                  <div>
                    <p className="text-xs text-slate-500 font-medium uppercase">Route</p>
                    <p className="font-semibold text-slate-900 dark:text-white mt-1">{trip.source} → {trip.destination}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-slate-500 font-medium uppercase">Distance</p>
                    <p className="font-semibold text-slate-900 dark:text-white mt-1">{trip.actual_distance || trip.planned_distance} km</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500 font-medium uppercase">Revenue</p>
                    <p className="font-semibold text-emerald-600 dark:text-emerald-400 mt-1">₹{(trip.revenue || 0).toLocaleString('en-IN')}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 py-3 border-y border-gray-200 dark:border-slate-800/60 text-sm">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Vehicle</p>
                    <p className="font-medium text-slate-700 dark:text-slate-200 truncate">{trip.vehicle.name} ({trip.vehicle.registration_number})</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Driver</p>
                    <p className="font-medium text-slate-700 dark:text-slate-200 truncate">{trip.driver.name}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        trip.driver.safety_score >= 80 ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-405' : trip.driver.safety_score >= 60 ? 'bg-amber-500/20 text-amber-600 dark:text-amber-405' : 'bg-rose-500/20 text-rose-600 dark:text-rose-455'
                      }`}>
                        Score: {trip.driver.safety_score}
                      </span>
                      {(() => {
                        const isExpired = new Date(trip.driver.license_expiry) < new Date();
                        return (
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            isExpired ? 'bg-rose-500/20 text-rose-600 dark:text-rose-405 border border-rose-500/30' : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-405'
                          }`}>
                            {isExpired ? 'License Expired' : 'License Valid'}
                          </span>
                        );
                      })()}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Cargo</p>
                    <p className="font-medium text-slate-700 dark:text-slate-200">{trip.cargo_weight} kg</p>
                  </div>
                </div>

                {!isSafetyOfficer && (
                  <div className="flex gap-2 pt-2">
                    {trip.status === 'Draft' && (
                      <>
                        <button onClick={() => dispatchMutation.mutate(trip.id)} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded font-medium text-sm transition">
                          Dispatch
                        </button>
                        <button onClick={() => handleCancel(trip.id)} className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 py-2 rounded font-medium text-sm border border-red-500/20 transition">
                          Cancel
                        </button>
                      </>
                    )}
                    {trip.status === 'Dispatched' && (
                      <>
                        <button 
                          onClick={() => setActiveCompletionTrip(trip)}
                          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded font-medium text-sm transition"
                        >
                          Complete Trip
                        </button>
                        <button onClick={() => handleCancel(trip.id)} className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 py-2 rounded font-medium text-sm border border-red-500/20 transition">
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          {trips.length === 0 && !loadingTrips && (
             <div className="col-span-full py-16 text-center text-slate-500 bg-slate-900/20 rounded-xl border border-slate-800 border-dashed">
               No trips found. Create a new trip to get started.
             </div>
          )}
        </div>
      )}

      {/* Complete Trip Overlay Modal */}
      {activeCompletionTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-gray-250 dark:border-slate-800 rounded-2xl p-6 shadow-2xl text-slate-800 dark:text-slate-100">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Complete Trip #{activeCompletionTrip.id.substring(0,8)}</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Final Odometer Reading (km)
                </label>
                <input 
                  type="number"
                  required
                  placeholder={`Current: ${activeCompletionTrip.vehicle.odometer} km`}
                  className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={completeDistance[activeCompletionTrip.id] || ''}
                  onChange={e => {
                    const finalOdo = Number(e.target.value);
                    setCompleteDistance({...completeDistance, [activeCompletionTrip.id]: finalOdo});
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Fuel Consumed (Liters)
                </label>
                <input 
                  type="number"
                  required
                  placeholder="Liters"
                  className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={completeFuelLiters[activeCompletionTrip.id] || ''}
                  onChange={e => setCompleteFuelLiters({...completeFuelLiters, [activeCompletionTrip.id]: Number(e.target.value)})}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Fuel Cost (₹)
                </label>
                <input 
                  type="number"
                  required
                  placeholder="₹ Cost"
                  className="w-full bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-800 rounded-lg p-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={completeFuelCost[activeCompletionTrip.id] || ''}
                  onChange={e => setCompleteFuelCost({...completeFuelCost, [activeCompletionTrip.id]: Number(e.target.value)})}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6 pt-4 border-t border-gray-150 dark:border-slate-800">
              <button 
                onClick={() => setActiveCompletionTrip(null)}
                className="flex-1 bg-gray-105 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 py-2 rounded font-medium text-sm transition cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  const finalOdo = completeDistance[activeCompletionTrip.id];
                  if (!finalOdo || finalOdo < activeCompletionTrip.vehicle.odometer) {
                    alert(`Final odometer must be greater than or equal to current vehicle odometer (${activeCompletionTrip.vehicle.odometer} km).`);
                    return;
                  }
                  const actualDistance = finalOdo - activeCompletionTrip.vehicle.odometer;
                  completeMutation.mutate({
                    id: activeCompletionTrip.id,
                    distance: actualDistance,
                    fuelLiters: completeFuelLiters[activeCompletionTrip.id] || undefined,
                    fuelCost: completeFuelCost[activeCompletionTrip.id] || undefined,
                  }, {
                    onSuccess: () => {
                      setActiveCompletionTrip(null);
                    }
                  });
                }}
                disabled={completeMutation.isPending}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded font-medium text-sm transition cursor-pointer"
              >
                {completeMutation.isPending ? 'Completing...' : 'Mark as Completed'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
