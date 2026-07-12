import { z } from 'zod';

export const driverStatusSchema = z.enum(['Available', 'OnTrip', 'OffDuty', 'Suspended']);
export type DriverStatus = z.infer<typeof driverStatusSchema>;

export const driverSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  license_number: z.string().min(1, 'License number is required'),
  license_category: z.string().min(1, 'License category is required'),
  license_expiry: z.preprocess((arg) => {
    if (typeof arg === 'string' || arg instanceof Date) return new Date(arg);
    return arg;
  }, z.date({ message: 'License expiry must be a valid date' })),
  contact_number: z.string().min(1, 'Contact number is required'),
  safety_score: z.number().int().min(0).max(100).default(100),
  status: driverStatusSchema.default('Available'),
});

export type DriverInput = z.infer<typeof driverSchema>;

export const driverCreateSchema = driverSchema;
export const driverUpdateSchema = driverSchema.partial();

export type DriverCreateInput = z.infer<typeof driverCreateSchema>;
export type DriverUpdateInput = z.infer<typeof driverUpdateSchema>;

