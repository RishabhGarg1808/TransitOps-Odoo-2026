import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getFuelLogs, createFuelLog, getExpenses, createExpense } from '../api/fuelExpense';
import { apiFetch, getCurrentUser } from '../api/auth.js';

export default function FuelExpensesPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'fuel' | 'expenses'>('fuel');

  const currentUser = getCurrentUser();
  const canEdit = currentUser?.role === 'fleet_manager';
  const [errorMsg, setErrorMsg] = useState('');

  const { data: fuelLogs = [] } = useQuery({ queryKey: ['fuelLogs'], queryFn: getFuelLogs });
  const { data: expenses = [] } = useQuery({ queryKey: ['expenses'], queryFn: getExpenses });
  const { data: trips = [] } = useQuery({ 
    queryKey: ['completed-trips'], 
    queryFn: async () => {
      const data = await apiFetch('/trips');
      return data.filter((t: any) => t.status === 'Completed');
    }
  });

  const { data: vehicles = [] } = useQuery({ 
    queryKey: ['all-vehicles'], 
    queryFn: () => apiFetch('/vehicles')
  });

  const [fuelData, setFuelData] = useState({ vehicle_id: '', trip_id: '', liters: 0, cost: 0 });
  const [expenseData, setExpenseData] = useState({ vehicle_id: '', category: '', amount: 0 });

  const fuelMutation = useMutation({
    mutationFn: createFuelLog,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fuelLogs'] });
      setFuelData({ vehicle_id: '', trip_id: '', liters: 0, cost: 0 });
    },
    onError: (err: any) => alert(err.message)
  });

  const expenseMutation = useMutation({
    mutationFn: createExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      setExpenseData({ vehicle_id: '', category: '', amount: 0 });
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

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Fuel & Expenses</h1>
      </div>

      <div className="mb-6 flex space-x-4 border-b border-gray-200">
        <button 
          className={`pb-2 px-1 font-medium ${activeTab === 'fuel' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
          onClick={() => setActiveTab('fuel')}
        >
          Fuel Logs
        </button>
        <button 
          className={`pb-2 px-1 font-medium ${activeTab === 'expenses' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
          onClick={() => setActiveTab('expenses')}
        >
          Other Expenses
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          {!canEdit && (
            <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
              <h3 className="font-bold text-gray-800">Summary (Read Only)</h3>
              <p className="text-sm text-gray-500 mt-2">
                Total Fuel Spend: ₹{fuelLogs.reduce((s: number, l: any) => s + l.cost, 0).toLocaleString()}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Total Other Expenses: ₹{expenses.reduce((s: number, e: any) => s + e.amount, 0).toLocaleString()}
              </p>
            </div>
          )}
          {canEdit && activeTab === 'fuel' && (
            <form onSubmit={submitFuel} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h2 className="font-bold text-lg mb-4 text-gray-800">Add Fuel Log</h2>
              {errorMsg && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-md text-sm">{errorMsg}</div>}
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle</label>
                  <select required className="w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 p-2 border bg-gray-50"
                    value={fuelData.vehicle_id} onChange={e => setFuelData({...fuelData, vehicle_id: e.target.value})}>
                    <option value="">Select vehicle...</option>
                    {vehicles.map((v: any) => <option key={v.id} value={v.id}>{v.registration_number}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Associated Trip (Optional)</label>
                  <select className="w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 p-2 border bg-gray-50"
                    value={fuelData.trip_id} onChange={e => setFuelData({...fuelData, trip_id: e.target.value})}>
                    <option value="">None</option>
                    {trips.map((t: any) => <option key={t.id} value={t.id}>Trip #{t.id.substring(0,8)} ({t.source}-{t.destination})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Liters</label>
                  <input required type="number" min="0" step="0.1" className="w-full border-gray-300 rounded-md shadow-sm p-2 border bg-gray-50"
                    value={fuelData.liters} onChange={e => setFuelData({...fuelData, liters: Number(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cost (₹)</label>
                  <input required type="number" min="0" step="0.01" className="w-full border-gray-300 rounded-md shadow-sm p-2 border bg-gray-50"
                    value={fuelData.cost} onChange={e => setFuelData({...fuelData, cost: Number(e.target.value)})} />
                </div>
                <button type="submit" disabled={fuelMutation.isPending} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-md font-medium mt-4">
                  {fuelMutation.isPending ? 'Saving...' : 'Save Fuel Log'}
                </button>
              </div>
            </form>
          )}
          {canEdit && activeTab === 'expenses' && (
            <form onSubmit={submitExpense} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h2 className="font-bold text-lg mb-4 text-gray-800">Add Expense</h2>
              {errorMsg && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-md text-sm">{errorMsg}</div>}
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle</label>
                  <select required className="w-full border-gray-300 rounded-md shadow-sm p-2 border bg-gray-50"
                    value={expenseData.vehicle_id} onChange={e => setExpenseData({...expenseData, vehicle_id: e.target.value})}>
                    <option value="">Select vehicle...</option>
                    {vehicles.map((v: any) => <option key={v.id} value={v.id}>{v.registration_number}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <select required className="w-full border-gray-300 rounded-md shadow-sm p-2 border bg-gray-50"
                    value={expenseData.category} onChange={e => setExpenseData({...expenseData, category: e.target.value})}>
                    <option value="">Select category...</option>
                    <option value="Toll">Toll</option>
                    <option value="Parking">Parking</option>
                    <option value="Fine">Fine / Ticket</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                  <input required type="number" min="0" step="0.01" className="w-full border-gray-300 rounded-md shadow-sm p-2 border bg-gray-50"
                    value={expenseData.amount} onChange={e => setExpenseData({...expenseData, amount: Number(e.target.value)})} />
                </div>
                <button type="submit" disabled={expenseMutation.isPending} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-md font-medium mt-4">
                  {expenseMutation.isPending ? 'Saving...' : 'Save Expense'}
                </button>
              </div>
            </form>
          )}
        </div>
        
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            {activeTab === 'fuel' ? (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vehicle</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Liters</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cost</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {fuelLogs.map((log: any) => (
                    <tr key={log.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(log.log_date).toLocaleDateString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{log.vehicle?.registration_number}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{log.liters} L</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">₹{log.cost}</td>
                    </tr>
                  ))}
                  {fuelLogs.length === 0 && <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">No fuel logs found.</td></tr>}
                </tbody>
              </table>
            ) : (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vehicle</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {expenses.map((exp: any) => (
                    <tr key={exp.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(exp.expense_date).toLocaleDateString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{exp.vehicle?.registration_number}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{exp.category}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">₹{exp.amount}</td>
                    </tr>
                  ))}
                  {expenses.length === 0 && <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">No expenses found.</td></tr>}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
