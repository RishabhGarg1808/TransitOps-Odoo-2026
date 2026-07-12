import { z } from 'zod';

export const fuelLogSchema = z.object({
  vehicle_id: z.string().uuid('Invalid vehicle ID'),
  trip_id: z.string().uuid('Invalid trip ID').optional(),
  liters: z.number().positive('Liters must be positive'),
  cost: z.number().positive('Cost must be positive'),
  log_date: z.preprocess((arg) => {
    if (typeof arg === 'string' || arg instanceof Date) return new Date(arg);
    return arg;
  }, z.date({ message: 'Log date must be a valid date' })).default(() => new Date()),
});

export type FuelLogInput = z.infer<typeof fuelLogSchema>;

export const expenseSchema = z.object({
  vehicle_id: z.string().uuid('Invalid vehicle ID'),
  category: z.string().min(1, 'Category is required'),
  amount: z.number().positive('Amount must be positive'),
  expense_date: z.preprocess((arg) => {
    if (typeof arg === 'string' || arg instanceof Date) return new Date(arg);
    return arg;
  }, z.date({ message: 'Expense date must be a valid date' })).default(() => new Date()),
});

export type ExpenseInput = z.infer<typeof expenseSchema>;
