import { apiFetch } from './auth.js';

export const getTrips = async () => {
  return apiFetch('/trips');
};

export const getAvailableVehicles = async () => {
  return apiFetch('/trips/available-vehicles');
};

export const getAvailableDrivers = async () => {
  return apiFetch('/trips/available-drivers');
};

export const createTrip = async (data: any) => {
  return apiFetch('/trips', {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

export const dispatchTrip = async (id: string) => {
  return apiFetch(`/trips/${id}/dispatch`, {
    method: 'POST',
  });
};

export const completeTrip = async (id: string, actual_distance: number, fuel_liters?: number, fuel_cost?: number) => {
  return apiFetch(`/trips/${id}/complete`, {
    method: 'POST',
    body: JSON.stringify({ actual_distance, fuel_liters, fuel_cost }),
  });
};

export const cancelTrip = async (id: string) => {
  return apiFetch(`/trips/${id}/cancel`, {
    method: 'POST',
  });
};
