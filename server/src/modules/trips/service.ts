import { prisma } from '../../lib/prisma.js';
import { Prisma } from '@prisma/client';
import { TripInput, TripStatus, tripWithVehicleLoadSchema } from 'shared';

export class TripService {
  static async getAll(filters: { status?: TripStatus; driverId?: string }) {
    const where: any = {};
    if (filters.status) where.status = filters.status;
    if (filters.driverId) where.driver_id = filters.driverId;
    return prisma.trip.findMany({
      where,
      include: {
        vehicle: true,
        driver: true,
      },
    });
  }

  static async getById(id: string) {
    const trip = await prisma.trip.findUnique({
      where: { id },
      include: { vehicle: true, driver: true },
    });
    if (!trip) {
      throw { status: 404, message: 'Trip not found' };
    }
    return trip;
  }

  static async getAvailableVehicles() {
    // Only Available vehicles (excludes OnTrip, InShop, Retired)
    return prisma.vehicle.findMany({
      where: { status: 'Available' },
    });
  }

  static async getAvailableDrivers() {
    // Only Available, non-suspended drivers, and license must not be expired
    const now = new Date();
    return prisma.driver.findMany({
      where: {
        status: 'Available',
        license_expiry: {
          gt: now,
        },
      },
    });
  }

  static async create(data: TripInput & { creator_id?: string }) {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: data.vehicle_id },
    });
    if (!vehicle) {
      throw { status: 400, message: 'Vehicle not found' };
    }

    const driver = await prisma.driver.findUnique({
      where: { id: data.driver_id },
    });
    if (!driver) {
      throw { status: 400, message: 'Driver not found' };
    }

    // Shared Zod schema validation for cargo limit
    const loadCheck = tripWithVehicleLoadSchema.safeParse({
      trip: data,
      max_load_capacity: vehicle.max_load_capacity,
    });

    if (!loadCheck.success) {
      throw {
        status: 400,
        message: loadCheck.error.errors[0]?.message || 'Cargo weight exceeds vehicle capacity',
      };
    }

    return prisma.trip.create({
      data: {
        vehicle_id: data.vehicle_id,
        driver_id: data.driver_id,
        creator_id: data.creator_id,
        source: data.source,
        destination: data.destination,
        cargo_weight: data.cargo_weight,
        planned_distance: data.planned_distance,
        revenue: data.revenue || 0,
        status: 'Draft',
      },
    });
  }

  static async dispatch(id: string) {
    const trip = await this.getById(id);

    if (trip.status !== 'Draft') {
      throw { status: 400, message: `Cannot dispatch trip from status: ${trip.status}` };
    }

    if (trip.vehicle.status !== 'Available') {
      throw { status: 409, message: `Vehicle ${trip.vehicle.registration_number} is not available (Status: ${trip.vehicle.status})` };
    }

    if (trip.driver.status !== 'Available') {
      throw { status: 409, message: `Driver ${trip.driver.name} is not available (Status: ${trip.driver.status})` };
    }

    // Transaction to update trip, vehicle, and driver status
    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updatedTrip = await tx.trip.update({
        where: { id },
        data: { status: 'Dispatched' },
      });

      await tx.vehicle.update({
        where: { id: trip.vehicle_id },
        data: { status: 'OnTrip' },
      });

      await tx.driver.update({
        where: { id: trip.driver_id },
        data: { status: 'OnTrip' },
      });

      return updatedTrip;
    });
  }

  static async complete(id: string, actualDistance: number, fuelLiters?: number, fuelCost?: number) {
    const trip = await this.getById(id);

    if (trip.status !== 'Dispatched') {
      throw { status: 400, message: `Cannot complete trip from status: ${trip.status}` };
    }

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updatedTrip = await tx.trip.update({
        where: { id },
        data: {
          status: 'Completed',
          actual_distance: actualDistance,
        },
      });

      // Increment vehicle odometer
      await tx.vehicle.update({
        where: { id: trip.vehicle_id },
        data: {
          status: 'Available',
          odometer: {
            increment: actualDistance,
          },
        },
      });

      await tx.driver.update({
        where: { id: trip.driver_id },
        data: { status: 'Available' },
      });

      // Insert Fuel Log if entered directly upon completion
      if (fuelLiters && fuelCost) {
        await tx.fuelLog.create({
          data: {
            vehicle_id: trip.vehicle_id,
            trip_id: id,
            liters: fuelLiters,
            cost: fuelCost,
          },
        });
      }

      return updatedTrip;
    });
  }

  static async cancel(id: string) {
    const trip = await this.getById(id);

    if (trip.status === 'Completed' || trip.status === 'Cancelled') {
      throw { status: 400, message: `Cannot cancel trip in status: ${trip.status}` };
    }

    if (trip.status === 'Draft') {
      return prisma.trip.update({
        where: { id },
        data: { status: 'Cancelled' },
      });
    }

    // If Dispatched, we must restore vehicle/driver status to Available
    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updatedTrip = await tx.trip.update({
        where: { id },
        data: { status: 'Cancelled' },
      });

      await tx.vehicle.update({
        where: { id: trip.vehicle_id },
        data: { status: 'Available' },
      });

      await tx.driver.update({
        where: { id: trip.driver_id },
        data: { status: 'Available' },
      });

      return updatedTrip;
    });
  }
}
