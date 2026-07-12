import { apiFetch } from './auth.js';
import type { VehicleCreateInput, VehicleUpdateInput, VehicleStatus } from 'shared';

export interface Vehicle {
  id: string;
  registration_number: string;
  name: string;
  type: string;
  max_load_capacity: number;
  odometer: number;
  acquisition_cost: number;
  status: VehicleStatus;
  region: string;
  createdAt: string;
  updatedAt: string;
}

export async function getVehicles(filters: { status?: string; type?: string; region?: string } = {}): Promise<Vehicle[]> {
  const params = new URLSearchParams();
  if (filters.status) params.append('status', filters.status);
  if (filters.type) params.append('type', filters.type);
  if (filters.region) params.append('region', filters.region);
  
  const query = params.toString() ? `?${params.toString()}` : '';
  return apiFetch(`/vehicles${query}`);
}

export async function createVehicle(data: VehicleCreateInput): Promise<Vehicle> {
  return apiFetch('/vehicles', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateVehicle(id: string, data: VehicleUpdateInput): Promise<Vehicle> {
  return apiFetch(`/vehicles/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}
