const API_BASE = 'http://localhost:4000';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

export const getMaintenanceLogs = async () => {
  const res = await fetch(`${API_BASE}/maintenance`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch maintenance logs');
  return res.json();
};

export const createMaintenanceLog = async (data: any) => {
  const res = await fetch(`${API_BASE}/maintenance`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create maintenance log');
  return res.json();
};

export const closeMaintenanceLog = async (id: string, cost: number) => {
  const res = await fetch(`${API_BASE}/maintenance/${id}/close`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ cost }),
  });
  if (!res.ok) throw new Error('Failed to close maintenance log');
  return res.json();
};
