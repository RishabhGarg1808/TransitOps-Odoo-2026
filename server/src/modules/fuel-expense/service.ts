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

  static async getFuelLogs(filters: { driverId?: string } = {}) {
    const where: any = {};
    if (filters.driverId) {
      where.trip = {
        driver_id: filters.driverId,
      };
    }
    return prisma.fuelLog.findMany({
      where,
      include: { vehicle: true, trip: true },
    });
  }

  static async getExpenses() {
    return prisma.expense.findMany({
      include: { vehicle: true },
    });
  }

  static async getOperationalCosts() {
    const vehicles = await prisma.vehicle.findMany({
      include: {
        fuelLogs: true,
        maintenanceLogs: true,
      },
    });

    return vehicles.map(vehicle => {
      const fuelTotal = vehicle.fuelLogs.reduce((sum, log) => sum + log.cost, 0);
      const maintenanceTotal = vehicle.maintenanceLogs.reduce((sum, log) => sum + log.cost, 0);
      return {
        vehicle_id: vehicle.id,
        registration_number: vehicle.registration_number,
        fuel_cost: fuelTotal,
        maintenance_cost: maintenanceTotal,
        total_operational_cost: fuelTotal + maintenanceTotal,
      };
    });
  }
}
