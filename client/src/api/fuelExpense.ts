const API_BASE = 'http://localhost:4000';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

export const getFuelLogs = async () => {
  const res = await fetch(`${API_BASE}/fuel-logs`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch fuel logs');
  return res.json();
};

export const createFuelLog = async (data: any) => {
  const res = await fetch(`${API_BASE}/fuel-logs`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create fuel log');
  return res.json();
};

export const getExpenses = async () => {
  const res = await fetch(`${API_BASE}/expenses`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch expenses');
  return res.json();
};

export const createExpense = async (data: any) => {
  const res = await fetch(`${API_BASE}/expenses`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create expense');
  return res.json();
};

export const getOperationalCosts = async () => {
  const res = await fetch(`${API_BASE}/operational-costs`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch operational costs');
  return res.json();
};
