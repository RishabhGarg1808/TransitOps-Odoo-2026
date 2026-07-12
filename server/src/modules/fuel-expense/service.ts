import { prisma } from '../../lib/prisma.js';
import { FuelLogInput, ExpenseInput } from 'shared';

export class FuelExpenseService {
  static async createFuelLog(data: FuelLogInput) {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: data.vehicle_id },
    });
    if (!vehicle) {
      throw { status: 400, message: 'Vehicle not found' };
    }

    if (data.trip_id) {
      const trip = await prisma.trip.findUnique({
        where: { id: data.trip_id },
      });
      if (!trip) {
        throw { status: 400, message: 'Trip not found' };
      }
    }

    return prisma.fuelLog.create({ data });
  }

  static async createExpense(data: ExpenseInput) {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: data.vehicle_id },
    });
    if (!vehicle) {
      throw { status: 400, message: 'Vehicle not found' };
    }

    return prisma.expense.create({ data });
  }

  static async getFuelLogs() {
    return prisma.fuelLog.findMany({
      include: { vehicle: true, trip: true },
    });
  }

  static async getExpenses() {
    return prisma.expense.findMany({
      include: { vehicle: true },
    });
  }
}
