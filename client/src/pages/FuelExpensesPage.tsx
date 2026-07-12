import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getFuelLogs, createFuelLog, getExpenses, createExpense } from '../api/fuelExpense.js';
import { apiFetch, getCurrentUser } from '../api/auth.js';

export default function FuelExpensesPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'fuel' | 'expenses'>('fuel');
  const [searchTerm, setSearchTerm] = useState('');

  const currentUser = getCurrentUser();
  const isDriver = currentUser?.role === 'driver';
  const isAnalyst = currentUser?.role === 'financial_analyst';
  const canEdit = currentUser?.role === 'fleet_manager' || isDriver || isAnalyst;

  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  const { data: allFuelLogs = [] } = useQuery({ queryKey: ['fuelLogs'], queryFn: getFuelLogs });
  const { data: allExpenses = [] } = useQuery({ queryKey: ['expenses'], queryFn: getExpenses });
  
  const { data: trips = [] } = useQuery({ 
    queryKey: ['completed-trips'], 
    queryFn: () => apiFetch('/trips')
  });

  const { data: vehicles = [] } = useQuery({ 
    queryKey: ['all-vehicles'], 
    queryFn: () => apiFetch('/vehicles')
  });

  const fuelLogs = allFuelLogs.filter((l: any) => {
    if (dateRange.start && new Date(l.log_date) < new Date(dateRange.start)) return false;
    if (dateRange.end && new Date(l.log_date) > new Date(dateRange.end)) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const trip = trips.find((t: any) => t.id === l.trip_id);
      return (
        l.vehicle?.registration_number?.toLowerCase().includes(term) ||
        trip?.source?.toLowerCase().includes(term) ||
        trip?.destination?.toLowerCase().includes(term)
      );
    }
    return true;
  });

  const expenses = allExpenses.filter((e: any) => {
    if (dateRange.start && new Date(e.expense_date) < new Date(dateRange.start)) return false;
    if (dateRange.end && new Date(e.expense_date) > new Date(dateRange.end)) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      return (
        e.vehicle?.registration_number?.toLowerCase().includes(term) ||
        e.category?.toLowerCase().includes(term)
      );
    }
    return true;
  });

  const [showFuelModal, setShowFuelModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);

  const [fuelData, setFuelData] = useState({ vehicle_id: '', trip_id: '', liters: 0, cost: 0, date: '' });
  const [expenseData, setExpenseData] = useState({ vehicle_id: '', category: '', amount: 0, date: '' });
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isDriver && trips.length > 0) {
      const activeTrip = trips.find((t: any) => t.status === 'Dispatched');
      if (activeTrip) {
        setFuelData(prev => ({
          ...prev,
          vehicle_id: activeTrip.vehicle_id,
          trip_id: activeTrip.id,
        }));
        setExpenseData(prev => ({
          ...prev,
          vehicle_id: activeTrip.vehicle_id,
        }));
      }
    }
  }, [isDriver, trips]);

  const fuelMutation = useMutation({
    mutationFn: createFuelLog,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fuelLogs'] });
      queryClient.invalidateQueries({ queryKey: ['driverFuelLogs'] });
      setShowFuelModal(false);
      const activeTrip = isDriver ? trips.find((t: any) => t.status === 'Dispatched') : null;
      setFuelData({ 
        vehicle_id: activeTrip ? activeTrip.vehicle_id : '', 
        trip_id: activeTrip ? activeTrip.id : '', 
        liters: 0, 
        cost: 0,
        date: ''
      });
    },
    onError: (err: any) => setErrorMsg(err.message)
  });

  const expenseMutation = useMutation({
    mutationFn: createExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      setShowExpenseModal(false);
      const activeTrip = isDriver ? trips.find((t: any) => t.status === 'Dispatched') : null;
      setExpenseData({ 
        vehicle_id: activeTrip ? activeTrip.vehicle_id : '', 
        category: '', 
        amount: 0,
        date: ''
      });
    },
    onError: (err: any) => setErrorMsg(err.message)
  });

  const submitFuel = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (fuelData.liters <= 0 || fuelData.cost <= 0) {
      setErrorMsg('Liters and Cost must be greater than 0.');
      return;
    }
    const payload: any = {
      vehicle_id: fuelData.vehicle_id,
      trip_id: fuelData.trip_id || undefined,
      liters: Number(fuelData.liters),
      cost: Number(fuelData.cost),
    };
    if (fuelData.date) {
      payload.log_date = new Date(fuelData.date).toISOString();
    }
    fuelMutation.mutate(payload);
  };

  const submitExpense = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (expenseData.amount <= 0) {
      setErrorMsg('Amount must be greater than 0.');
      return;
    }
    const payload: any = {
      vehicle_id: expenseData.vehicle_id,
      category: expenseData.category,
      amount: Number(expenseData.amount),
    };
    if (expenseData.date) {
      payload.expense_date = new Date(expenseData.date).toISOString();
    }
    expenseMutation.mutate(payload);
  };

  const completedTrips = trips.filter((t: any) => t.status === 'Completed');
  const activeTripsForDropdown = trips.filter((t: any) => t.status === 'Dispatched' || t.status === 'Draft');

  const currentRecords = activeTab === 'fuel' ? fuelLogs : expenses;
  const currentTotal = activeTab === 'fuel' 
    ? fuelLogs.reduce((s: number, l: any) => s + l.cost, 0)
    : expenses.reduce((s: number, e: any) => s + e.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Fuel & Expenses</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Track fuel logs and operational overhead costs.</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg p-2 text-sm focus:ring-1 focus:ring-blue-500"
            value={dateRange.start}
            onChange={e => setDateRange({ ...dateRange, start: e.target.value })}
            title="Start Date"
          />
          <span className="text-gray-500 dark:text-gray-400">-</span>
          <input
            type="date"
            className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg p-2 text-sm focus:ring-1 focus:ring-blue-500"
            value={dateRange.end}
            onChange={e => setDateRange({ ...dateRange, end: e.target.value })}
            title="End Date"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 p-4 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4 text-sm">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-500 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
            </svg>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={activeTab === 'fuel' ? 'Search vehicle, route…' : 'Search vehicle, category…'}
              className="pl-9 pr-8 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition w-56"
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-slate-500 transition" aria-label="Clear">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            )}
          </div>
          <span className="text-gray-300 dark:text-slate-600">|</span>
          <span className="text-gray-600 dark:text-gray-300">Showing <strong>{currentRecords.length}</strong> records</span>
          <span className="text-gray-300 dark:text-slate-600">|</span>
          <span className="text-gray-600 dark:text-gray-300">Total: <strong className="text-gray-900 dark:text-white">₹{currentTotal.toLocaleString('en-IN')}</strong></span>
        </div>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-800 dark:text-white rounded-lg font-medium transition print:hidden">Export PDF</button>
          <button className="px-3 py-1.5 text-sm bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 text-blue-600 dark:text-blue-400 rounded-lg font-medium transition print:hidden">Export CSV</button>
          {canEdit && (
            <button 
              onClick={() => activeTab === 'fuel' ? setShowFuelModal(true) : setShowExpenseModal(true)}
              className="px-4 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium shadow-sm transition active:scale-95 ml-2 print:hidden"
            >
              {activeTab === 'fuel' ? '+ Log Fuel' : '+ Add Expense'}
            </button>
          )}
        </div>
      </div>

      <div className="flex space-x-6 border-b border-gray-200 dark:border-slate-800">
        <button 
          className={`pb-2 px-1 text-sm font-semibold transition-all ${activeTab === 'fuel' ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
          onClick={() => setActiveTab('fuel')}
        >
          Fuel Logs
        </button>
        <button 
          className={`pb-2 px-1 text-sm font-semibold transition-all ${activeTab === 'expenses' ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
          onClick={() => setActiveTab('expenses')}
        >
          Other Expenses
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm">
        {activeTab === 'fuel' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-50 dark:bg-slate-900/50 text-gray-500 dark:text-slate-400 text-xs border-b border-gray-100 dark:border-slate-700">
                <tr>
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6">Vehicle</th>
                  <th className="py-4 px-6">Trip</th>
                  <th className="py-4 px-6">Liters</th>
                  <th className="py-4 px-6">Cost (₹)</th>
                  <th className="py-4 px-6">Efficiency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-700/50 text-sm text-gray-700 dark:text-slate-300">
                {fuelLogs.map((log: any) => {
                  const trip = trips.find((t: any) => t.id === log.trip_id);
                  const eff = trip && log.liters > 0 ? ((trip.actual_distance || trip.planned_distance) / log.liters).toFixed(1) : '-';
                  return (
                    <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/80 transition">
                      <td className="py-4 px-6">{new Date(log.log_date).toLocaleDateString()}</td>
                      <td className="py-4 px-6 font-semibold text-gray-900 dark:text-white">{log.vehicle?.registration_number || '-'}</td>
                      <td className="py-4 px-6 text-gray-500 dark:text-gray-400">{trip ? `${trip.source} → ${trip.destination}` : '-'}</td>
                      <td className="py-4 px-6">{log.liters} L</td>
                      <td className="py-4 px-6">₹{log.cost.toLocaleString('en-IN')}</td>
                      <td className="py-4 px-6">{eff !== '-' ? `${eff} km/L` : '-'}</td>
                    </tr>
                  )
                })}
                {fuelLogs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gray-500 dark:text-slate-500">
                      No fuel logs found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-50 dark:bg-slate-900/50 text-gray-500 dark:text-slate-400 text-xs border-b border-gray-100 dark:border-slate-700">
                <tr>
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6">Vehicle</th>
                  <th className="py-4 px-6">Category</th>
                  <th className="py-4 px-6">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-700/50 text-sm text-gray-700 dark:text-slate-300">
                {expenses.map((exp: any) => (
                  <tr key={exp.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/80 transition">
                    <td className="py-4 px-6">{new Date(exp.expense_date).toLocaleDateString()}</td>
                    <td className="py-4 px-6 font-semibold text-gray-900 dark:text-white">{exp.vehicle?.registration_number || '-'}</td>
                    <td className="py-4 px-6">{exp.category}</td>
                    <td className="py-4 px-6">₹{exp.amount.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
                {expenses.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-gray-500 dark:text-slate-500">
                      No expenses found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Fuel Modal */}
      {showFuelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl w-full max-w-md border border-gray-200 dark:border-slate-800">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Log Fuel Entry</h2>
            {errorMsg && <div className="p-3 bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 rounded-lg text-sm mb-4">{errorMsg}</div>}
            <form onSubmit={submitFuel} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">Vehicle</label>
                <select 
                  required 
                  className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg p-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                  value={fuelData.vehicle_id} 
                  onChange={e => setFuelData({...fuelData, vehicle_id: e.target.value})}
                  disabled={isDriver}
                >
                  <option value="">Select vehicle...</option>
                  {vehicles.map((v: any) => <option key={v.id} value={v.id}>{v.registration_number} - {v.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">Trip (Optional)</label>
                <select 
                  className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg p-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                  value={fuelData.trip_id} 
                  onChange={e => setFuelData({...fuelData, trip_id: e.target.value})}
                  disabled={isDriver}
                >
                  <option value="">None</option>
                  {(isDriver ? activeTripsForDropdown : completedTrips).map((t: any) => (
                    <option key={t.id} value={t.id}>Trip #{t.id.substring(0,8)} ({t.source} → {t.destination})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">Liters</label>
                  <input 
                    required type="number" min="0" step="0.1" 
                    className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg p-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={fuelData.liters || ''} 
                    onChange={e => setFuelData({...fuelData, liters: Number(e.target.value)})} 
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">Cost (₹)</label>
                  <input 
                    required type="number" min="0" step="0.01" 
                    className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg p-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={fuelData.cost || ''} 
                    onChange={e => setFuelData({...fuelData, cost: Number(e.target.value)})} 
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">Date</label>
                <input 
                  type="date"
                  className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg p-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={fuelData.date} 
                  onChange={e => setFuelData({...fuelData, date: e.target.value})} 
                />
              </div>
              <div className="flex gap-3 justify-end mt-6">
                <button type="button" onClick={() => setShowFuelModal(false)} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-slate-800 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-700 transition">Cancel</button>
                <button type="submit" disabled={fuelMutation.isPending} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition shadow">
                  {fuelMutation.isPending ? 'Saving...' : 'Save Fuel Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Expense Modal */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl w-full max-w-md border border-gray-200 dark:border-slate-800">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Add Expense</h2>
            {errorMsg && <div className="p-3 bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 rounded-lg text-sm mb-4">{errorMsg}</div>}
            <form onSubmit={submitExpense} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">Vehicle</label>
                <select 
                  required 
                  className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg p-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                  value={expenseData.vehicle_id} 
                  onChange={e => setExpenseData({...expenseData, vehicle_id: e.target.value})}
                  disabled={isDriver}
                >
                  <option value="">Select vehicle...</option>
                  {vehicles.map((v: any) => <option key={v.id} value={v.id}>{v.registration_number} - {v.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">Category</label>
                  <select 
                    required 
                    className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg p-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={expenseData.category} 
                    onChange={e => setExpenseData({...expenseData, category: e.target.value})}
                  >
                    <option value="">Select...</option>
                    <option value="Toll">Toll</option>
                    <option value="Parking">Parking</option>
                    <option value="Insurance">Insurance</option>
                    <option value="Registration">Registration</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">Amount (₹)</label>
                  <input 
                    required type="number" min="0" step="0.01" 
                    className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg p-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={expenseData.amount || ''} 
                    onChange={e => setExpenseData({...expenseData, amount: Number(e.target.value)})} 
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-1">Date</label>
                <input 
                  type="date"
                  className="w-full bg-white dark:bg-slate-950 border border-gray-300 dark:border-slate-800 rounded-lg p-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={expenseData.date} 
                  onChange={e => setExpenseData({...expenseData, date: e.target.value})} 
                />
              </div>
              <div className="flex gap-3 justify-end mt-6">
                <button type="button" onClick={() => setShowExpenseModal(false)} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-slate-800 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-700 transition">Cancel</button>
                <button type="submit" disabled={expenseMutation.isPending} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition shadow">
                  {expenseMutation.isPending ? 'Saving...' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
