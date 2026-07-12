import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTrips, getAvailableVehicles, getAvailableDrivers, createTrip, dispatchTrip, completeTrip, cancelTrip } from '../api/trips.js';

export default function TripsPage() {
  const queryClient = useQueryClient();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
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

  const createMutation = useMutation({
    mutationFn: createTrip,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      queryClient.invalidateQueries({ queryKey: ['available-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['available-drivers'] });
      setShowCreateForm(false);
      setCreateError(null);
      setFormData({ vehicle_id: '', driver_id: '', source: '', destination: '', cargo_weight: 0, planned_distance: 0, revenue: 0 });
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

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Trips Management</h1>
        <button 
          onClick={() => { setShowCreateForm(!showCreateForm); setCreateError(null); }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium shadow-sm transition-all active:scale-95"
        >
          {showCreateForm ? 'Cancel' : '+ New Trip'}
        </button>
      </div>

      {showCreateForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {createError && (
            <div className="col-span-1 md:col-span-2 bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm text-center">
              {createError}
            </div>
          )}
          <div className="col-span-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle</label>
            <select 
              required
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 p-2.5 border bg-gray-50"
              value={formData.vehicle_id}
              onChange={e => setFormData({...formData, vehicle_id: e.target.value})}
            >
              <option value="">Select a vehicle...</option>
              {vehicles.map((v: any) => (
                <option key={v.id} value={v.id}>{v.registration_number} - {v.name} (Max: {v.max_load_capacity}kg)</option>
              ))}
            </select>
          </div>
          
          <div className="col-span-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Driver</label>
            <select 
              required
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 p-2.5 border bg-gray-50"
              value={formData.driver_id}
              onChange={e => setFormData({...formData, driver_id: e.target.value})}
            >
              <option value="">Select a driver...</option>
              {drivers.map((d: any) => (
                <option key={d.id} value={d.id}>{d.name} (License: {d.license_number})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Source</label>
            <input 
              required type="text" 
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 p-2.5 border bg-gray-50"
              value={formData.source} onChange={e => setFormData({...formData, source: e.target.value})} 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Destination</label>
            <input 
              required type="text" 
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 p-2.5 border bg-gray-50"
              value={formData.destination} onChange={e => setFormData({...formData, destination: e.target.value})} 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cargo Weight (kg)</label>
            <input 
              required type="number" min="0" step="0.1"
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 p-2.5 border bg-gray-50"
              value={formData.cargo_weight} onChange={e => setFormData({...formData, cargo_weight: Number(e.target.value)})} 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Planned Distance (km)</label>
            <input 
              required type="number" min="0" step="0.1"
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 p-2.5 border bg-gray-50"
              value={formData.planned_distance} onChange={e => setFormData({...formData, planned_distance: Number(e.target.value)})} 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Revenue (₹)</label>
            <input 
              required type="number" min="0" step="0.01"
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 p-2.5 border bg-gray-50"
              value={formData.revenue} onChange={e => setFormData({...formData, revenue: Number(e.target.value)})} 
            />
          </div>

          <div className="col-span-1 md:col-span-2 flex justify-end mt-2">
            <button type="submit" disabled={createMutation.isPending} className="bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded-md font-medium shadow-sm">
              {createMutation.isPending ? 'Creating...' : 'Create Draft Trip'}
            </button>
          </div>
        </form>
      )}

      {loadingTrips ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>
      ) : (
        <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
          {trips.map((trip: any) => (
            <div key={trip.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
              <div className="p-5 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider
                  ${trip.status === 'Draft' ? 'bg-gray-200 text-gray-800' : 
                    trip.status === 'Dispatched' ? 'bg-blue-100 text-blue-800' :
                    trip.status === 'Completed' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  {trip.status}
                </span>
                <div className="text-sm text-gray-500 font-mono">Trip #{trip.id.substring(0,8)}</div>
              </div>
              
              <div className="p-5 space-y-4">
                <div className="flex justify-between">
                  <div>
                    <p className="text-xs text-gray-500 font-medium uppercase">Route</p>
                    <p className="font-semibold text-gray-900 mt-1">{trip.source} → {trip.destination}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500 font-medium uppercase">Distance</p>
                    <p className="font-semibold text-gray-900 mt-1">{trip.actual_distance || trip.planned_distance} km</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500 font-medium uppercase">Revenue</p>
                    <p className="font-semibold text-emerald-600 mt-1">₹{(trip.revenue || 0).toLocaleString()}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 py-3 border-y border-gray-100">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Vehicle</p>
                    <p className="font-medium text-sm truncate">{trip.vehicle.name} ({trip.vehicle.registration_number})</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Driver</p>
                    <p className="font-medium text-sm truncate">{trip.driver.name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Cargo</p>
                    <p className="font-medium text-sm">{trip.cargo_weight} kg</p>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  {trip.status === 'Draft' && (
                    <>
                      <button onClick={() => dispatchMutation.mutate(trip.id)} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded font-medium text-sm">
                        Dispatch
                      </button>
                      <button onClick={() => cancelMutation.mutate(trip.id)} className="flex-1 bg-red-50 hover:bg-red-100 text-red-700 py-2 rounded font-medium text-sm border border-red-200">
                        Cancel
                      </button>
                    </>
                  )}
                  {trip.status === 'Dispatched' && (
                    <div className="w-full flex flex-col gap-3 p-3 bg-gray-50 border border-gray-150 rounded-lg">
                      <p className="text-xs font-semibold text-gray-700 uppercase">Complete Trip Details</p>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] text-gray-500 font-medium mb-0.5">Distance (km)</label>
                          <input 
                            type="number" 
                            placeholder="Traveled" 
                            className="w-full border p-1.5 rounded text-xs"
                            value={completeDistance[trip.id] === undefined ? trip.planned_distance : completeDistance[trip.id]}
                            onChange={e => setCompleteDistance({...completeDistance, [trip.id]: Number(e.target.value)})}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-500 font-medium mb-0.5">Fuel (Liters)</label>
                          <input 
                            type="number" 
                            placeholder="Optional" 
                            className="w-full border p-1.5 rounded text-xs"
                            value={completeFuelLiters[trip.id] || ''}
                            onChange={e => setCompleteFuelLiters({...completeFuelLiters, [trip.id]: Number(e.target.value)})}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-500 font-medium mb-0.5">Fuel Cost (₹)</label>
                          <input 
                            type="number" 
                            placeholder="Optional" 
                            className="w-full border p-1.5 rounded text-xs"
                            value={completeFuelCost[trip.id] || ''}
                            onChange={e => setCompleteFuelCost({...completeFuelCost, [trip.id]: Number(e.target.value)})}
                          />
                        </div>
                      </div>
                      <div className="flex gap-2 justify-end mt-1">
                        <button onClick={() => cancelMutation.mutate(trip.id)} className="bg-red-50 hover:bg-red-100 text-red-700 px-3 py-1.5 rounded font-medium text-xs border border-red-200">
                          Cancel
                        </button>
                        <button 
                          onClick={() => completeMutation.mutate({ 
                            id: trip.id, 
                            distance: completeDistance[trip.id] === undefined ? trip.planned_distance : completeDistance[trip.id],
                            fuelLiters: completeFuelLiters[trip.id] || undefined,
                            fuelCost: completeFuelCost[trip.id] || undefined
                          })}
                          className="bg-green-600 hover:bg-green-700 text-white px-4 py-1.5 rounded font-medium text-xs whitespace-nowrap"
                        >
                          Complete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          {trips.length === 0 && !loadingTrips && (
             <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-xl border border-gray-100 border-dashed">
               No trips found. Create a new trip to get started.
             </div>
          )}
        </div>
      )}
    </div>
  );
}
