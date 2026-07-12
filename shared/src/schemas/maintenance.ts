import { z } from 'zod';

export const maintenanceStatusSchema = z.enum(['Open', 'Closed']);
export type MaintenanceStatus = z.infer<typeof maintenanceStatusSchema>;

export const maintenanceLogSchema = z.object({
  vehicle_id: z.string().uuid('Invalid vehicle ID'),
  description: z.string().min(1, 'Description is required'),
  status: maintenanceStatusSchema.default('Open'),
  cost: z.number().nonnegative('Cost must be non-negative').default(0),
});

export type MaintenanceLogInput = z.infer<typeof maintenanceLogSchema>;
