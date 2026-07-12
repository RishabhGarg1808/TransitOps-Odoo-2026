export {
  loginSchema,
  type LoginInput
} from './schemas/auth.js';

export {
  vehicleStatusSchema,
  type VehicleStatus,
  vehicleSchema,
  vehicleCreateSchema,
  type VehicleInput,
  type VehicleCreateInput,
  type VehicleUpdateInput
} from './schemas/vehicle.js';

export {
  driverStatusSchema,
  type DriverStatus,
  driverSchema,
  type DriverInput,
  driverCreateSchema,
  driverUpdateSchema,
  type DriverCreateInput,
  type DriverUpdateInput
} from './schemas/driver.js';

export {
  tripStatusSchema,
  type TripStatus,
  tripSchema,
  type TripInput,
  tripWithVehicleLoadSchema
} from './schemas/trip.js';

export {
  maintenanceStatusSchema,
  type MaintenanceStatus,
  maintenanceLogSchema,
  type MaintenanceLogInput
} from './schemas/maintenance.js';

export {
  fuelLogSchema,
  type FuelLogInput,
  expenseSchema,
  type ExpenseInput
} from './schemas/fuel-expense.js';

export {
  reportFilterSchema,
  type ReportFilterInput,
  dashboardKpiSchema,
  type DashboardKpi,
  fleetUtilizationSchema,
  type FleetUtilization
} from './schemas/reports.js';
