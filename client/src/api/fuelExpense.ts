import { apiFetch } from './auth.js';

export const getFuelLogs = async () => {
  return apiFetch('/fuel-logs');
};

export const createFuelLog = async (data: any) => {
  return apiFetch('/fuel-logs', {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

export const getExpenses = async () => {
  return apiFetch('/expenses');
};

export const createExpense = async (data: any) => {
  return apiFetch('/expenses', {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

export const getOperationalCosts = async () => {
  return apiFetch('/operational-costs');
};
