import { apiFetch } from './auth.js';
import type { DriverCreateInput, DriverUpdateInput, DriverStatus } from 'shared';

export interface Driver {
  id: string;
  name: string;
  license_number: string;
  license_category: string;
  license_expiry: string; // ISO date string
  contact_number: string;
  safety_score: number;
  status: DriverStatus;
  createdAt: string;
  updatedAt: string;
}

export async function getDrivers(filters: { status?: string; expired?: boolean } = {}): Promise<Driver[]> {
  const params = new URLSearchParams();
  if (filters.status) params.append('status', filters.status);
  if (filters.expired !== undefined) params.append('expired', String(filters.expired));
  
  const query = params.toString() ? `?${params.toString()}` : '';
  return apiFetch(`/drivers${query}`);
}

export async function createDriver(data: DriverCreateInput): Promise<Driver> {
  return apiFetch('/drivers', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateDriver(id: string, data: DriverUpdateInput): Promise<Driver> {
  return apiFetch(`/drivers/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function getDriver(id: string): Promise<Driver> {
  return apiFetch(`/drivers/${id}`);
}

export async function sendDriverReminder(id: string): Promise<{ message: string }> {
  return apiFetch(`/drivers/${id}/send-reminder`, {
    method: 'POST',
  });
}
