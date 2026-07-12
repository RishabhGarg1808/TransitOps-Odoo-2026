import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getMaintenanceLogs, createMaintenanceLog, closeMaintenanceLog } from '../api/maintenance.js';
import { apiFetch } from '../api/auth.js';
import { useToast } from '../components/Toast.js';
import { getCurrentUser } from '../api/auth.js';

export default function MaintenancePage() {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();
  const currentUser = getCurrentUser();
  const isFleetManager = currentUser?.role === 'fleet_manager';

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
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
    queryFn: () => apiFetch('/trips/available-vehicles'),
    enabled: isFleetManager,
  });

  const createMutation = useMutation({
    mutationFn: createMaintenanceLog,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      queryClient.invalidateQueries({ queryKey: ['available-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      setShowCreateForm(false);
      setFormData({ vehicle_id: '', description: '', cost: 0 });
      success('Maintenance log opened. Vehicle status set to In Shop.');
    },
    onError: (err: any) => {
      toastError(err.message || 'Failed to log maintenance');
    }
  });

  const closeMutation = useMutation({
    mutationFn: ({ id, cost }: { id: string, cost: number }) => closeMaintenanceLog(id, cost),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      queryClient.invalidateQueries({ queryKey: ['available-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      success('Maintenance log closed. Vehicle status set to Available.');
    },
    onError: (err: any) => {
      toastError(err.message || 'Failed to close maintenance log');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      ...formData,
      cost: Number(formData.cost),
    });
  };

  const filteredLogs = logs.filter((log: any) => {
    if (statusFilter && log.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      return (
        log.vehicle?.registration_number?.toLowerCase().includes(term) ||
        log.vehicle?.name?.toLowerCase().includes(term) ||
        log.description?.toLowerCase().includes(term)
      );
    }
    return true;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto text-slate-800 dark:text-slate-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Maintenance Logs</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Open maintenance tickets to send vehicles to the workshop or resolve outstanding tasks.</p>
        </div>
        {isFleetManager && (
          <button 
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-lg font-medium shadow-sm transition-all active:scale-95 cursor-pointer"
          >
            {showCreateForm ? 'Cancel' : '+ New Maintenance'}
          </button>
        )}
      </div>

      {showCreateForm && isFleetManager && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-gray-150 dark:border-slate-800 mb-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="col-span-1 md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-350 mb-1">Vehicle</label>
            <select 
              required
              className="w-full border-gray-355 dark:border-slate-800 dark:bg-slate-950 dark:text-white rounded-md shadow-sm focus:ring-amber-500 focus:border-amber-500 p-2.5 border bg-gray-50 cursor-pointer"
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
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-350 mb-1">Description</label>
            <input 
              required type="text" 
              className="w-full border-gray-300 dark:border-slate-800 dark:bg-slate-950 dark:text-white rounded-md shadow-sm focus:ring-amber-500 focus:border-amber-500 p-2.5 border bg-gray-50"
              value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} 
            />
          </div>

          <div className="col-span-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-350 mb-1">Initial Cost Estimate (₹)</label>
            <input 
              required type="number" min="0" step="0.01"
              className="w-full border-gray-300 dark:border-slate-800 dark:bg-slate-950 dark:text-white rounded-md shadow-sm focus:ring-amber-500 focus:border-amber-500 p-2.5 border bg-gray-50"
              value={formData.cost} onChange={e => setFormData({...formData, cost: Number(e.target.value)})} 
            />
          </div>

          <div className="col-span-1 md:col-span-2 flex justify-end mt-2">
            <button type="submit" disabled={createMutation.isPending} className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2.5 rounded-md font-medium shadow-sm cursor-pointer">
              {createMutation.isPending ? 'Logging...' : 'Log Maintenance'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center mb-4 bg-white dark:bg-slate-900 border border-gray-150 dark:border-slate-800 p-4 rounded-xl">
        <div className="relative flex-1 max-w-xs">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
          </svg>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by vehicle or description…"
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-950 text-gray-700 dark:text-slate-200 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-500 transition"
          />
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-sm font-semibold text-slate-500">Status:</span>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="bg-gray-50 dark:bg-slate-950 border border-gray-200 dark:border-slate-850 dark:text-slate-300 text-sm rounded py-1.5 px-3 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
          >
            <option value="">All Logs</option>
            <option value="Open">Open</option>
            <option value="Closed">Closed</option>
          </select>
        </div>
      </div>

      {loadingLogs ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div></div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-850 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100 dark:divide-slate-800">
              <thead className="bg-gray-55 dark:bg-slate-950/50">
                <tr className="text-slate-400 dark:text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <th className="px-6 py-3 text-left">Status</th>
                  <th className="px-6 py-3 text-left">Vehicle</th>
                  <th className="px-6 py-3 text-left">Description</th>
                  <th className="px-6 py-3 text-left">Cost</th>
                  {isFleetManager && <th className="px-6 py-3 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60 text-sm text-slate-700 dark:text-slate-350">
                {filteredLogs.map((log: any) => (
                  <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-850/20 transition">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 inline-flex text-xs leading-5 font-bold rounded-full border
                        ${log.status === 'Open' 
                          ? 'bg-amber-50 dark:bg-amber-955/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/30' 
                          : 'bg-slate-100 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700/30'}`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap font-semibold text-slate-900 dark:text-white">
                      {log.vehicle.registration_number}
                    </td>
                    <td className="px-6 py-4 text-slate-500 dark:text-slate-400 font-medium">
                      {log.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap font-bold text-slate-800 dark:text-slate-200">
                      ₹{log.cost.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    {isFleetManager && (
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-semibold">
                        {log.status === 'Open' ? (
                          <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                            <input 
                              type="number" 
                              placeholder="Final cost" 
                              className="border border-gray-300 dark:border-slate-800 dark:bg-slate-950 dark:text-white p-1.5 rounded text-xs w-28"
                              value={closeCost[log.id] === undefined ? '' : closeCost[log.id]}
                              onChange={e => setCloseCost({...closeCost, [log.id]: Number(e.target.value)})}
                            />
                            <button 
                              onClick={() => {
                                const costToSubmit = closeCost[log.id] === undefined ? log.cost : closeCost[log.id];
                                closeMutation.mutate({ id: log.id, cost: costToSubmit });
                              }}
                              className="text-white bg-slate-800 hover:bg-slate-900 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-700 hover:border-slate-600 px-3.5 py-1.5 rounded-lg transition cursor-pointer text-xs font-bold"
                            >
                              Close Log
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-600 font-normal italic text-xs">Closed</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={isFleetManager ? 5 : 4} className="px-6 py-12 text-center text-slate-400">
                      No maintenance records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
