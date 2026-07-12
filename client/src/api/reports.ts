import { getMockDashboard, getMockReports, getMockMonthlyCosts } from './__mocks__/reports.js';
import { getToken } from './auth.js';

export interface VehicleReportItem {
  id: string;
  registration_number: string;
  name: string;
  type: string;
  odometer: number;
  status: 'Available' | 'OnTrip' | 'InShop' | 'Retired';
  region: string;
  acquisition_cost: number;
  revenue: number;
  fuelCost: number;
  maintenanceCost: number;
  otherExpenses: number;
  totalOperationalCost: number;
  fuelEfficiency: number; // km per liter
  roi: number; // % ROI
  tripsCount: number;
}

const API_BASE_URL = 'http://localhost:4000';

export async function fetchDashboardKpis(
  filters: { vehicleType?: string; vehicleStatus?: string; startDate?: string; endDate?: string; region?: string } = {},
  useMock = false
) {
  if (useMock) {
    return getMockDashboard();
  }

  const queryParams = new URLSearchParams();
  if (filters.vehicleType) queryParams.append('type', filters.vehicleType);
  if (filters.vehicleStatus) queryParams.append('status', filters.vehicleStatus);
  if (filters.startDate) queryParams.append('startDate', filters.startDate);
  if (filters.endDate) queryParams.append('endDate', filters.endDate);
  if (filters.region) queryParams.append('region', filters.region);

  const response = await fetch(`${API_BASE_URL}/reports/dashboard?${queryParams.toString()}`);
  if (!response.ok) {
    throw new Error('Failed to fetch live dashboard KPIs');
  }
  return response.json();
}

export async function fetchVehicleReports(
  filters: { vehicleType?: string; vehicleStatus?: string; region?: string } = {},
  useMock = false
) {
  if (useMock) {
    return getMockReports(filters);
  }

  const queryParams = new URLSearchParams();
  if (filters.vehicleType) queryParams.append('type', filters.vehicleType);
  if (filters.vehicleStatus) queryParams.append('status', filters.vehicleStatus);
  if (filters.region) queryParams.append('region', filters.region);

  const response = await fetch(`${API_BASE_URL}/reports/fleet-utilization?${queryParams.toString()}`);
  if (!response.ok) {
    throw new Error('Failed to fetch live vehicle reports');
  }
  return response.json();
}

export function getExportCsvUrl(
  filters: { vehicleType?: string; vehicleStatus?: string; region?: string } = {},
  useMock = false
) {
  if (useMock) {
    // Generate a local object URL for mock data CSV
    return '';
  }

  const queryParams = new URLSearchParams();
  if (filters.vehicleType) queryParams.append('type', filters.vehicleType);
  if (filters.vehicleStatus) queryParams.append('status', filters.vehicleStatus);
  if (filters.region) queryParams.append('region', filters.region);
  
  const token = getToken();
  if (token) {
    queryParams.append('token', token);
  }

  return `${API_BASE_URL}/reports/export.csv?${queryParams.toString()}`;
}

export async function fetchMonthlyOperationalCosts(months: number = 6, useMock = false) {
  if (useMock) {
    return getMockMonthlyCosts(months);
  }
  const response = await fetch(`${API_BASE_URL}/reports/monthly-costs?months=${months}`);
  if (!response.ok) {
    throw new Error('Failed to fetch monthly costs');
  }
  return response.json();
}
