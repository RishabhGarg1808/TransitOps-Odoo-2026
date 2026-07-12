import { apiFetch } from './auth.js';

export const getMaintenanceLogs = async () => {
  return apiFetch('/maintenance');
};

export const createMaintenanceLog = async (data: any) => {
  return apiFetch('/maintenance', {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

export const closeMaintenanceLog = async (id: string, cost: number) => {
  return apiFetch(`/maintenance/${id}/close`, {
    method: 'POST',
    body: JSON.stringify({ cost }),
  });
};
