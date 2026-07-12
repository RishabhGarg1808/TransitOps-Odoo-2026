import { z } from 'zod';

export const vehicleStatusSchema = z.enum(['Available', 'OnTrip', 'InShop', 'Retired']);
export type VehicleStatus = z.infer<typeof vehicleStatusSchema>;

export const vehicleSchema = z.object({
  registration_number: z.string().min(1, 'Registration number is required'),
  name: z.string().min(1, 'Name is required'),
  type: z.string().min(1, 'Type is required'),
  max_load_capacity: z.number().positive('Max load capacity must be positive'),
  odometer: z.number().nonnegative('Odometer must be non-negative'),
  acquisition_cost: z.number().positive('Acquisition cost must be positive'),
  status: vehicleStatusSchema.default('Available'),
  region: z.string().min(1, 'Region is required').default('North'),
});

export type VehicleInput = z.infer<typeof vehicleSchema>;

export const vehicleCreateSchema = vehicleSchema;
export const vehicleUpdateSchema = vehicleSchema.partial();

export type VehicleCreateInput = z.infer<typeof vehicleCreateSchema>;
export type VehicleUpdateInput = z.infer<typeof vehicleUpdateSchema>;

