import { type VehicleReportItem } from '../reports.js';

export const mockDashboardKpi = {
  vehicles: {
    total: 24,
    available: 15,
    onTrip: 6,
    inShop: 3,
  },
  drivers: {
    total: 30,
    available: 20,
    onDuty: 6,
    offDuty: 4,
  },
  trips: {
    total: 145,
    completed: 120,
    active: 6,
    pending: 19,
  },
  financials: {
    totalFuelCost: 15420.50,
    totalMaintenanceCost: 8340.00,
    totalOtherExpenses: 2100.00,
    totalOperationalCost: 25860.50,
  },
  utilizationRate: 25.0, // 6 onTrip / 24 non-retired * 100
};

export const mockVehicleReports: VehicleReportItem[] = [
  {
    id: '1',
    registration_number: 'TX-8921',
    name: 'Volvo FH16 Heavy Cargo',
    type: 'Heavy Truck',
    odometer: 14520.4,
    status: 'OnTrip',
    region: 'North',
    acquisition_cost: 120000,
    revenue: 25000,
    fuelCost: 3500,
    maintenanceCost: 1200,
    otherExpenses: 300,
    totalOperationalCost: 5000,
    fuelEfficiency: 2.8,
    roi: 16.7,
    tripsCount: 15,
  },
  {
    id: '2',
    registration_number: 'TX-4402',
    name: 'Scania R500 Flatbed',
    type: 'Heavy Truck',
    odometer: 9820.1,
    status: 'Available',
    region: 'South',
    acquisition_cost: 110000,
    revenue: 20000,
    fuelCost: 2800,
    maintenanceCost: 800,
    otherExpenses: 200,
    totalOperationalCost: 3800,
    fuelEfficiency: 3.1,
    roi: 14.7,
    tripsCount: 12,
  },
  {
    id: '3',
    registration_number: 'VN-1029',
    name: 'Ford Transit Cargo Van',
    type: 'Van',
    odometer: 24500.8,
    status: 'Available',
    region: 'East',
    acquisition_cost: 45000,
    revenue: 12000,
    fuelCost: 1800,
    maintenanceCost: 450,
    otherExpenses: 100,
    totalOperationalCost: 2350,
    fuelEfficiency: 8.5,
    roi: 21.4,
    tripsCount: 28,
  },
  {
    id: '4',
    registration_number: 'VN-5501',
    name: 'Mercedes Sprinter Delivery',
    type: 'Van',
    odometer: 18200.3,
    status: 'InShop',
    region: 'West',
    acquisition_cost: 48000,
    revenue: 8000,
    fuelCost: 2100,
    maintenanceCost: 1500,
    otherExpenses: 150,
    totalOperationalCost: 3750,
    fuelEfficiency: 7.9,
    roi: 8.9,
    tripsCount: 22,
  },
  {
    id: '5',
    registration_number: 'TX-1182',
    name: 'Isuzu NPR Box Truck',
    type: 'Box Truck',
    odometer: 32000.5,
    status: 'OnTrip',
    region: 'North',
    acquisition_cost: 65000,
    revenue: 18000,
    fuelCost: 4200,
    maintenanceCost: 2300,
    otherExpenses: 400,
    totalOperationalCost: 6900,
    fuelEfficiency: 5.2,
    roi: 17.1,
    tripsCount: 35,
  },
  {
    id: '6',
    registration_number: 'TX-3091',
    name: 'Kenworth T680 Semi',
    type: 'Semi Truck',
    odometer: 4500.0,
    status: 'Retired',
    region: 'South',
    acquisition_cost: 150000,
    revenue: 4000,
    fuelCost: 900,
    maintenanceCost: 12000,
    otherExpenses: 500,
    totalOperationalCost: 13400,
    fuelEfficiency: 2.5,
    roi: -6.3,
    tripsCount: 4,
  }
];

export const getMockDashboard = async () => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return mockDashboardKpi;
};

export const getMockReports = async (filters?: {
  vehicleType?: string;
  vehicleStatus?: string;
  region?: string;
}) => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  let filtered = [...mockVehicleReports];
  if (filters?.vehicleType) {
    filtered = filtered.filter(v => v.type.toLowerCase().includes(filters.vehicleType!.toLowerCase()));
  }
  if (filters?.vehicleStatus) {
    filtered = filtered.filter(v => v.status === filters.vehicleStatus);
  }
  if (filters?.region) {
    filtered = filtered.filter(v => v.region === filters.region);
  }
  return filtered;
};

export const mockMonthlyCosts = [
  { month: '2026-01', fuel: 42000, maintenance: 18000, other: 6000 },
  { month: '2026-02', fuel: 38500, maintenance: 12000, other: 4500 },
  { month: '2026-03', fuel: 41000, maintenance: 15000, other: 5000 },
  { month: '2026-04', fuel: 39000, maintenance: 11000, other: 4800 },
  { month: '2026-05', fuel: 43000, maintenance: 20000, other: 6200 },
  { month: '2026-06', fuel: 45000, maintenance: 14000, other: 5500 },
];

export const getMockMonthlyCosts = async (months: number = 6) => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return mockMonthlyCosts.slice(-months);
};
