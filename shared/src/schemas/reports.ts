import { z } from 'zod';
import { vehicleStatusSchema } from './vehicle.js';

export const reportFilterSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  vehicleType: z.string().optional(),
  vehicleStatus: vehicleStatusSchema.optional(),
  region: z.string().optional(),
});

export type ReportFilterInput = z.infer<typeof reportFilterSchema>;

export const dashboardKpiSchema = z.object({
  vehicles: z.object({
    total: z.number(),
    available: z.number(),
    onTrip: z.number(),
    inShop: z.number(),
  }),
  drivers: z.object({
    total: z.number(),
    available: z.number(),
  }),
  trips: z.object({
    total: z.number(),
    completed: z.number(),
    active: z.number(),
    pending: z.number(),
  }),
  financials: z.object({
    totalFuelCost: z.number(),
    totalMaintenanceCost: z.number(),
    totalOtherExpenses: z.number(),
    totalOperationalCost: z.number(),
  }),
});

export type DashboardKpi = z.infer<typeof dashboardKpiSchema>;

export const fleetUtilizationSchema = z.object({
  totalVehicles: z.number(),
  onTripVehicles: z.number(),
  utilizationRate: z.number(),
});

export type FleetUtilization = z.infer<typeof fleetUtilizationSchema>;
