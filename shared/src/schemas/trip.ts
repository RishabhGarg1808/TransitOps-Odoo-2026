import { z } from 'zod';

export const tripStatusSchema = z.enum(['Draft', 'Dispatched', 'Completed', 'Cancelled']);
export type TripStatus = z.infer<typeof tripStatusSchema>;

export const tripSchema = z.object({
  vehicle_id: z.string().uuid('Invalid vehicle ID'),
  driver_id: z.string().uuid('Invalid driver ID'),
  source: z.string().min(1, 'Source is required'),
  destination: z.string().min(1, 'Destination is required'),
  cargo_weight: z.number().positive('Cargo weight must be positive'),
  planned_distance: z.number().positive('Planned distance must be positive'),
  actual_distance: z.number().nonnegative('Actual distance must be non-negative').optional(),
  revenue: z.number().nonnegative('Revenue must be non-negative').optional().default(0),
  status: tripStatusSchema.default('Draft'),
});

export type TripInput = z.infer<typeof tripSchema>;

// Shared Zod schema validation that incorporates the max load capacity of the vehicle
export const tripWithVehicleLoadSchema = z.object({
  trip: tripSchema,
  max_load_capacity: z.number().positive(),
}).refine((data) => data.trip.cargo_weight <= data.max_load_capacity, {
  message: 'Cargo weight exceeds vehicle max load capacity',
  path: ['trip', 'cargo_weight'],
});
