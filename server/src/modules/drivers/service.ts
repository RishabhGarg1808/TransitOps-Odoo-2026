import { prisma } from '../../lib/prisma.js';
import { DriverInput, DriverStatus } from 'shared';

export class DriverService {
  static async getAll(filters: { status?: DriverStatus; expired?: boolean }) {
    const where: any = {};
    if (filters.status) where.status = filters.status;
    
    if (filters.expired !== undefined) {
      if (filters.expired) {
        where.license_expiry = {
          lt: new Date(),
        };
      } else {
        where.license_expiry = {
          gte: new Date(),
        };
      }
    }

    return prisma.driver.findMany({ where });
  }

  static async getById(id: string) {
    const driver = await prisma.driver.findUnique({ where: { id } });
    if (!driver) {
      throw { status: 404, message: 'Driver not found' };
    }
    return driver;
  }

  static async create(data: DriverInput) {
    return prisma.driver.create({ data });
  }

  static async update(id: string, data: Partial<DriverInput>) {
    await this.getById(id); // Throws 404 if not found
    return prisma.driver.update({
      where: { id },
      data,
    });
  }
}
