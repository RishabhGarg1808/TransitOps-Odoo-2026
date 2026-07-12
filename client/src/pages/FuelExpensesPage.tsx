import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getFuelLogs, createFuelLog, getExpenses, createExpense } from '../api/fuelExpense.js';
import { apiFetch, getCurrentUser } from '../api/auth.js';

export default function FuelExpensesPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'fuel' | 'expenses'>('fuel');

  const currentUser = getCurrentUser();
  const isDriver = currentUser?.role === 'driver';
  const canEdit = currentUser?.role === 'fleet_manager' || isDriver;
  const [errorMsg, setErrorMsg] = useState('');

  const { data: fuelLogs = [] } = useQuery({ queryKey: ['fuelLogs'], queryFn: getFuelLogs });
  const { data: expenses = [] } = useQuery({ queryKey: ['expenses'], queryFn: getExpenses });
  
  const { data: trips = [] } = useQuery({ 
    queryKey: ['completed-trips'], 
    queryFn: async () => {
      const data = await apiFetch('/trips');
      return data;
    }
  });

  const { data: vehicles = [] } = useQuery({ 
    queryKey: ['all-vehicles'], 
    queryFn: () => apiFetch('/vehicles')
  });

  const [fuelData, setFuelData] = useState({ vehicle_id: '', trip_id: '', liters: 0, cost: 0 });
  const [expenseData, setExpenseData] = useState({ vehicle_id: '', category: '', amount: 0 });

  // Pre-fill active vehicle and trip for driver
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
      // Reset unless active trip pre-fills
      const activeTrip = isDriver ? trips.find((t: any) => t.status === 'Dispatched') : null;
      setFuelData({ 
        vehicle_id: activeTrip ? activeTrip.vehicle_id : '', 
        trip_id: activeTrip ? activeTrip.id : '', 
        liters: 0, 
        cost: 0 
      });
    },
    onError: (err: any) => alert(err.message)
  });

  const expenseMutation = useMutation({
    mutationFn: createExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      const activeTrip = isDriver ? trips.find((t: any) => t.status === 'Dispatched') : null;
      setExpenseData({ 
        vehicle_id: activeTrip ? activeTrip.vehicle_id : '', 
        category: '', 
        amount: 0 
      });
    },
    onError: (err: any) => alert(err.message)
  });

  const submitFuel = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (fuelData.liters <= 0 || fuelData.cost <= 0) {
      setErrorMsg('Liters and Cost must be greater than 0.');
      return;
    }
    fuelMutation.mutate({
      ...fuelData,
      trip_id: fuelData.trip_id || undefined,
      liters: Number(fuelData.liters),
      cost: Number(fuelData.cost),
    });
  };

  const submitExpense = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (expenseData.amount <= 0) {
      setErrorMsg('Amount must be greater than 0.');
      return;
    }
    expenseMutation.mutate({
      ...expenseData,
      amount: Number(expenseData.amount),
    });
  };

  const completedTrips = trips.filter((t: any) => t.status === 'Completed');
  const activeTripsForDropdown = trips.filter((t: any) => t.status === 'Dispatched' || t.status === 'Draft');

  return (
    <div className="p-6 max-w-7xl mx-auto text-slate-100">
      <div className="flex justify-between items-center mb-8 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Fuel & Expenses</h1>
          <p className="text-sm text-slate-400 mt-1">Track fuel logs and operational overhead costs.</p>
        </div>
      </div>

      <div className="mb-6 flex space-x-6 border-b border-slate-800">
        <button 
          className={`pb-2 px-1 text-sm font-semibold transition-all ${activeTab === 'fuel' ? 'border-b-2 border-blue-500 text-blue-400' : 'text-slate-400 hover:text-slate-200'}`}
          onClick={() => setActiveTab('fuel')}
        >
          Fuel Logs
        </button>
        <button 
          className={`pb-2 px-1 text-sm font-semibold transition-all ${activeTab === 'expenses' ? 'border-b-2 border-blue-500 text-blue-400' : 'text-slate-400 hover:text-slate-200'}`}
          onClick={() => setActiveTab('expenses')}
        >
          Other Expenses
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Side: Summary & Form */}
        <div className="lg:col-span-1 space-y-6">
          {/* Summary Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <h3 className="font-bold text-white text-md mb-4 uppercase tracking-wider text-xs text-slate-400">Expenses Summary</h3>
            <div className="space-y-2">
              <p className="text-sm text-slate-300">
                Total Fuel Logged: <span className="font-bold text-white">₹{fuelLogs.reduce((s: number, l: any) => s + l.cost, 0).toLocaleString('en-IN')}</span>
              </p>
              <p className="text-sm text-slate-300">
                Total Other Expenses: <span className="font-bold text-white">₹{expenses.reduce((s: number, e: any) => s + e.amount, 0).toLocaleString('en-IN')}</span>
              </p>
            </div>
          </div>

          {/* Forms */}
          {canEdit && activeTab === 'fuel' && (
            <form onSubmit={submitFuel} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <h2 className="font-bold text-lg text-white">Log Fuel Intake</h2>
              {errorMsg && <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-sm">{errorMsg}</div>}
              
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Vehicle</label>
                <select 
                  required 
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                  value={fuelData.vehicle_id} 
                  onChange={e => setFuelData({...fuelData, vehicle_id: e.target.value})}
                  disabled={isDriver}
                >
                  <option value="">Select vehicle...</option>
                  {vehicles.map((v: any) => <option key={v.id} value={v.id}>{v.registration_number} - {v.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Associated Trip (Optional)</label>
                <select 
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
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

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Liters</label>
                <input 
                  required type="number" min="0" step="0.1" 
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={fuelData.liters || ''} 
                  onChange={e => setFuelData({...fuelData, liters: Number(e.target.value)})} 
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Cost (₹)</label>
                <input 
                  required type="number" min="0" step="0.01" 
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={fuelData.cost || ''} 
                  onChange={e => setFuelData({...fuelData, cost: Number(e.target.value)})} 
                />
              </div>

              <button 
                type="submit" 
                disabled={fuelMutation.isPending} 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-semibold transition active:scale-95 mt-4"
              >
                {fuelMutation.isPending ? 'Saving...' : 'Save Fuel Log'}
              </button>
            </form>
          )}

          {canEdit && activeTab === 'expenses' && (
            <form onSubmit={submitExpense} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <h2 className="font-bold text-lg text-white">Log Expense</h2>
              {errorMsg && <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-sm">{errorMsg}</div>}
              
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Vehicle</label>
                <select 
                  required 
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                  value={expenseData.vehicle_id} 
                  onChange={e => setExpenseData({...expenseData, vehicle_id: e.target.value})}
                  disabled={isDriver}
                >
                  <option value="">Select vehicle...</option>
                  {vehicles.map((v: any) => <option key={v.id} value={v.id}>{v.registration_number} - {v.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Category</label>
                <select 
                  required 
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={expenseData.category} 
                  onChange={e => setExpenseData({...expenseData, category: e.target.value})}
                >
                  <option value="">Select category...</option>
                  <option value="Toll">Toll</option>
                  <option value="Parking">Parking</option>
                  <option value="Fine">Fine / Ticket</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Amount (₹)</label>
                <input 
                  required type="number" min="0" step="0.01" 
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={expenseData.amount || ''} 
                  onChange={e => setExpenseData({...expenseData, amount: Number(e.target.value)})} 
                />
              </div>

              <button 
                type="submit" 
                disabled={expenseMutation.isPending} 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-semibold transition active:scale-95 mt-4"
              >
                {expenseMutation.isPending ? 'Saving...' : 'Save Expense'}
              </button>
            </form>
          )}
        </div>
        
        {/* Right Side: Table List */}
        <div className="lg:col-span-2">
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden shadow-xl backdrop-blur-md">
            {activeTab === 'fuel' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-900/80 text-slate-400 text-xs border-b border-slate-800">
                    <tr>
                      <th className="py-4 px-6">Date</th>
                      <th className="py-4 px-6">Vehicle</th>
                      <th className="py-4 px-6">Liters</th>
                      <th className="py-4 px-6">Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-sm text-slate-300">
                    {fuelLogs.map((log: any) => (
                      <tr key={log.id} className="hover:bg-slate-850/30 transition">
                        <td className="py-4 px-6">{new Date(log.log_date).toLocaleDateString()}</td>
                        <td className="py-4 px-6 font-semibold text-white">{log.vehicle?.registration_number || '-'}</td>
                        <td className="py-4 px-6">{log.liters} L</td>
                        <td className="py-4 px-6">₹{log.cost.toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                    {fuelLogs.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-12 text-center text-slate-500">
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
                  <thead className="bg-slate-900/80 text-slate-400 text-xs border-b border-slate-800">
                    <tr>
                      <th className="py-4 px-6">Date</th>
                      <th className="py-4 px-6">Vehicle</th>
                      <th className="py-4 px-6">Category</th>
                      <th className="py-4 px-6">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-sm text-slate-300">
                    {expenses.map((exp: any) => (
                      <tr key={exp.id} className="hover:bg-slate-850/30 transition">
                        <td className="py-4 px-6">{new Date(exp.expense_date).toLocaleDateString()}</td>
                        <td className="py-4 px-6 font-semibold text-white">{exp.vehicle?.registration_number || '-'}</td>
                        <td className="py-4 px-6">{exp.category}</td>
                        <td className="py-4 px-6">₹{exp.amount.toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                    {expenses.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-12 text-center text-slate-500">
                          No expenses found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
