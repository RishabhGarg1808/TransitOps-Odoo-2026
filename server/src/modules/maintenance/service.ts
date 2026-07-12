import { prisma } from '../../lib/prisma.js';
import { Prisma } from '@prisma/client';
import { MaintenanceLogInput } from 'shared';

export class MaintenanceService {
  static async getAll() {
    return prisma.maintenanceLog.findMany({
      include: { vehicle: true },
    });
  }

  static async getById(id: string) {
    const log = await prisma.maintenanceLog.findUnique({
      where: { id },
      include: { vehicle: true },
    });
    if (!log) {
      throw { status: 404, message: 'Maintenance log not found' };
    }
    return log;
  }

  static async create(data: MaintenanceLogInput) {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: data.vehicle_id },
    });
    if (!vehicle) {
      throw { status: 400, message: 'Vehicle not found' };
    }

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const log = await tx.maintenanceLog.create({
        data: {
          vehicle_id: data.vehicle_id,
          description: data.description,
          status: 'Open',
          cost: data.cost,
        },
      });

      await tx.vehicle.update({
        where: { id: data.vehicle_id },
        data: { status: 'InShop' },
      });

      return log;
    });
  }

  static async close(id: string, cost: number) {
    const log = await this.getById(id);

    if (log.status === 'Closed') {
      throw { status: 400, message: 'Maintenance log is already closed' };
    }

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updatedLog = await tx.maintenanceLog.update({
        where: { id },
        data: {
          status: 'Closed',
          cost: cost,
        },
      });

      // Restore vehicle status to Available, unless it has been Retired
      if (log.vehicle.status !== 'Retired') {
        await tx.vehicle.update({
          where: { id: log.vehicle_id },
          data: { status: 'Available' },
        });
      }

      return updatedLog;
    });
  }
}
