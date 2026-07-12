import { prisma } from '../../lib/prisma.js';
import { VehicleInput, VehicleStatus } from 'shared';

export class VehicleService {
  static async getAll(filters: { status?: VehicleStatus; type?: string; region?: string }) {
    const where: any = {};
    if (filters.status) where.status = filters.status;
    if (filters.type) where.type = { contains: filters.type, mode: 'insensitive' };
    if (filters.region) where.region = { equals: filters.region, mode: 'insensitive' };
    
    return prisma.vehicle.findMany({ where });
  }

  static async getById(id: string) {
    const vehicle = await prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) {
      throw { status: 404, message: 'Vehicle not found' };
    }
    return vehicle;
  }

  static async create(data: VehicleInput) {
    try {
      return await prisma.vehicle.create({ data });
    } catch (err: any) {
      // Check Prisma unique constraint violation code (P2002)
      if (err.code === 'P2002') {
        throw { status: 409, message: 'Registration number already exists' };
      }
      throw err;
    }
  }

  static async update(id: string, data: Partial<VehicleInput>) {
    try {
      await this.getById(id); // Throws 404 if not found
      return await prisma.vehicle.update({
        where: { id },
        data,
      });
    } catch (err: any) {
      if (err.code === 'P2002') {
        throw { status: 409, message: 'Registration number already exists' };
      }
      throw err;
    }
  }
}
