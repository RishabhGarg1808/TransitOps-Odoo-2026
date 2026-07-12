const API_BASE = 'http://localhost:4000';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

export const getTrips = async () => {
  const res = await fetch(`${API_BASE}/trips`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch trips');
  return res.json();
};

export const getAvailableVehicles = async () => {
  const res = await fetch(`${API_BASE}/trips/available-vehicles`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch vehicles');
  return res.json();
};

export const getAvailableDrivers = async () => {
  const res = await fetch(`${API_BASE}/trips/available-drivers`, { headers: getHeaders() });
  if (!res.ok) throw new Error('Failed to fetch drivers');
  return res.json();
};

export const createTrip = async (data: any) => {
  const res = await fetch(`${API_BASE}/trips`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.message || 'Failed to create trip');
  }
  return res.json();
};

export const dispatchTrip = async (id: string) => {
  const res = await fetch(`${API_BASE}/trips/${id}/dispatch`, {
    method: 'POST',
    headers: getHeaders(),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.message || 'Failed to dispatch trip');
  }
  return res.json();
};

export const completeTrip = async (id: string, actual_distance: number, fuel_liters?: number, fuel_cost?: number) => {
  const res = await fetch(`${API_BASE}/trips/${id}/complete`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ actual_distance, fuel_liters, fuel_cost }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.message || 'Failed to complete trip');
  }
  return res.json();
};

export const cancelTrip = async (id: string) => {
  const res = await fetch(`${API_BASE}/trips/${id}/cancel`, {
    method: 'POST',
    headers: getHeaders(),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.message || 'Failed to cancel trip');
  }
  return res.json();
};
