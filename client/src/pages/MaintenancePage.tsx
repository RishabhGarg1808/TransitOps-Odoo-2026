import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getMaintenanceLogs, createMaintenanceLog, closeMaintenanceLog } from '../api/maintenance';

export default function MaintenancePage() {
  const queryClient = useQueryClient();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    vehicle_id: '',
    description: '',
    cost: 0,
  });
  const [closeCost, setCloseCost] = useState<Record<string, number>>({});

  const { data: logs = [], isLoading: loadingLogs } = useQuery({ queryKey: ['maintenance'], queryFn: getMaintenanceLogs });
  
  // Quick fetch for available vehicles to populate the dropdown
  const { data: vehicles = [] } = useQuery({ 
    queryKey: ['available-vehicles'], 
    queryFn: async () => {
      const res = await fetch('http://localhost:4000/trips/available-vehicles');
      return res.json();
    }
  });

  const createMutation = useMutation({
    mutationFn: createMaintenanceLog,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      queryClient.invalidateQueries({ queryKey: ['available-vehicles'] });
      setShowCreateForm(false);
      setFormData({ vehicle_id: '', description: '', cost: 0 });
    },
    onError: (err: any) => alert(err.message)
  });

  const closeMutation = useMutation({
    mutationFn: ({ id, cost }: { id: string, cost: number }) => closeMaintenanceLog(id, cost),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      queryClient.invalidateQueries({ queryKey: ['available-vehicles'] });
    },
    onError: (err: any) => alert(err.message)
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      ...formData,
      cost: Number(formData.cost),
    });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Maintenance Logs</h1>
        <button 
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-lg font-medium shadow-sm transition-all active:scale-95"
        >
          {showCreateForm ? 'Cancel' : '+ New Maintenance'}
        </button>
      </div>

      {showCreateForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="col-span-1 md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle</label>
            <select 
              required
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-amber-500 focus:border-amber-500 p-2.5 border bg-gray-50"
              value={formData.vehicle_id}
              onChange={e => setFormData({...formData, vehicle_id: e.target.value})}
            >
              <option value="">Select an available vehicle...</option>
              {vehicles.map((v: any) => (
                <option key={v.id} value={v.id}>{v.registration_number} - {v.name}</option>
              ))}
            </select>
          </div>

          <div className="col-span-1 md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <input 
              required type="text" 
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-amber-500 focus:border-amber-500 p-2.5 border bg-gray-50"
              value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} 
            />
          </div>

          <div className="col-span-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Initial Cost Estimate (₹)</label>
            <input 
              required type="number" min="0" step="0.01"
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-amber-500 focus:border-amber-500 p-2.5 border bg-gray-50"
              value={formData.cost} onChange={e => setFormData({...formData, cost: Number(e.target.value)})} 
            />
          </div>

          <div className="col-span-1 md:col-span-2 flex justify-end mt-2">
            <button type="submit" disabled={createMutation.isPending} className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2.5 rounded-md font-medium shadow-sm">
              {createMutation.isPending ? 'Logging...' : 'Log Maintenance'}
            </button>
          </div>
        </form>
      )}

      {loadingLogs ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div></div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vehicle</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cost</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {logs.map((log: any) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                      ${log.status === 'Open' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-800'}`}>
                      {log.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {log.vehicle.registration_number}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {log.description}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    ₹{log.cost}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {log.status === 'Open' && (
                      <div className="flex items-center justify-end gap-2">
                        <input 
                          type="number" 
                          placeholder="Final cost" 
                          className="border border-gray-300 p-1.5 rounded text-sm w-24"
                          value={closeCost[log.id] || ''}
                          onChange={e => setCloseCost({...closeCost, [log.id]: Number(e.target.value)})}
                        />
                        <button 
                          onClick={() => closeMutation.mutate({ id: log.id, cost: closeCost[log.id] || log.cost })}
                          className="text-white bg-gray-800 hover:bg-gray-900 px-3 py-1.5 rounded"
                        >
                          Close Log
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    No maintenance logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
