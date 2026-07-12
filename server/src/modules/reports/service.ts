import { prisma } from '../../lib/prisma.js';
import { VehicleStatus, DriverStatus, TripStatus } from '@prisma/client';

export interface ReportFilters {
  status?: VehicleStatus;
  type?: string;
  startDate?: string;
  endDate?: string;
  region?: string;
}

export class ReportsService {
  /**
   * Helper to compute operational cost for a vehicle.
   * TODO: Swap with Person B's aggregation method once they expose it in FuelExpenseService or MaintenanceService.
   */
  private static async calculateVehicleOperationalCost(
    vehicleId: string,
    dateFilter: { gte?: Date; lte?: Date } = {}
  ) {
    const fuelCostAgg = await prisma.fuelLog.aggregate({
      where: {
        vehicle_id: vehicleId,
        ...(dateFilter.gte || dateFilter.lte ? { log_date: dateFilter } : {}),
      },
      _sum: { cost: true },
    });

    const maintenanceCostAgg = await prisma.maintenanceLog.aggregate({
      where: {
        vehicle_id: vehicleId,
        status: 'Closed',
        ...(dateFilter.gte || dateFilter.lte ? { createdAt: dateFilter } : {}),
      },
      _sum: { cost: true },
    });

    const otherExpenseAgg = await prisma.expense.aggregate({
      where: {
        vehicle_id: vehicleId,
        ...(dateFilter.gte || dateFilter.lte ? { expense_date: dateFilter } : {}),
      },
      _sum: { amount: true },
    });

    const fuel = Number(fuelCostAgg._sum.cost || 0);
    const maintenance = Number(maintenanceCostAgg._sum.cost || 0);
    const other = Number(otherExpenseAgg._sum.amount || 0);

    return {
      fuel,
      maintenance,
      other,
      total: fuel + maintenance + other,
    };
  }

  static async getDashboard(filters: ReportFilters = {}) {
    const dateFilter: { gte?: Date; lte?: Date } = {};
    if (filters.startDate) dateFilter.gte = new Date(filters.startDate);
    if (filters.endDate) dateFilter.lte = new Date(filters.endDate);

    const hasDateFilter = !!(filters.startDate || filters.endDate);

    // 1. Vehicle counts (by status/type/region)
    const vehicleWhere: any = {};
    if (filters.type) vehicleWhere.type = { contains: filters.type, mode: 'insensitive' };
    if (filters.status) vehicleWhere.status = filters.status;
    if (filters.region) vehicleWhere.region = { equals: filters.region, mode: 'insensitive' };

    const vehicles = await prisma.vehicle.findMany({ where: vehicleWhere });
    const totalVehicles = vehicles.length;
    const availableVehicles = vehicles.filter(v => v.status === 'Available').length;
    const onTripVehicles = vehicles.filter(v => v.status === 'OnTrip').length;
    const inShopVehicles = vehicles.filter(v => v.status === 'InShop').length;
    const retiredVehicles = vehicles.filter(v => v.status === 'Retired').length;

    // Active vehicles (excludes Retired)
    const activeVehiclesCount = totalVehicles - retiredVehicles;

    // Utilization Rate % = (OnTrip vehicles) / (non-retired vehicles) * 100
    const utilizationRate = activeVehiclesCount > 0
      ? Math.round((onTripVehicles / activeVehiclesCount) * 100 * 100) / 100
      : 0;

    // 2. Driver counts
    const driverWhere: any = {};
    if (filters.status) {
      // If we filtered by vehicle status, map it to driver status where possible or ignore
      if (filters.status === 'OnTrip') driverWhere.status = 'OnTrip';
      else if (filters.status === 'Available') driverWhere.status = 'Available';
    }
    const drivers = await prisma.driver.findMany({ where: driverWhere });
    const totalDrivers = drivers.length;
    const availableDrivers = drivers.filter(d => d.status === 'Available').length;
    const onTripDrivers = drivers.filter(d => d.status === 'OnTrip').length;

    // Load vehicle IDs in the region if filtered
    let vehicleIds: string[] | undefined = undefined;
    if (filters.region) {
      const vehiclesInRegion = await prisma.vehicle.findMany({
        where: { region: { equals: filters.region, mode: 'insensitive' } },
        select: { id: true },
      });
      vehicleIds = vehiclesInRegion.map(v => v.id);
    }

    // 3. Trips counts
    const tripWhere: any = {};
    if (hasDateFilter) {
      tripWhere.createdAt = dateFilter;
    }
    if (vehicleIds) {
      tripWhere.vehicle_id = { in: vehicleIds };
    }
    const trips = await prisma.trip.findMany({ where: tripWhere });
    const totalTrips = trips.length;
    const completedTrips = trips.filter(t => t.status === 'Completed').length;
    const activeTrips = trips.filter(t => t.status === 'Dispatched').length;
    const pendingTrips = trips.filter(t => t.status === 'Draft').length;

    // 4. Financial Calculations
    const baseFilter = vehicleIds ? { vehicle_id: { in: vehicleIds } } : {};
    
    const fuelCostAgg = await prisma.fuelLog.aggregate({
      where: {
        ...baseFilter,
        ...(hasDateFilter ? { log_date: dateFilter } : {}),
      },
      _sum: { cost: true },
    });
    const totalFuelCost = Number(fuelCostAgg?._sum?.cost || 0);

    const maintenanceCostAgg = await prisma.maintenanceLog.aggregate({
      where: {
        ...baseFilter,
        status: 'Closed',
        ...(hasDateFilter ? { createdAt: dateFilter } : {}),
      },
      _sum: { cost: true },
    });
    const totalMaintenanceCost = Number(maintenanceCostAgg?._sum?.cost || 0);

    const expenseAgg = await prisma.expense.aggregate({
      where: {
        ...baseFilter,
        ...(hasDateFilter ? { expense_date: dateFilter } : {}),
      },
      _sum: { amount: true },
    });
    const totalOtherExpenses = Number(expenseAgg?._sum?.amount || 0);

    const totalOperationalCost = totalFuelCost + totalMaintenanceCost + totalOtherExpenses;

    return {
      vehicles: {
        total: totalVehicles,
        active: activeVehiclesCount,
        available: availableVehicles,
        onTrip: onTripVehicles,
        inShop: inShopVehicles,
        retired: retiredVehicles,
      },
      drivers: {
        total: totalDrivers,
        available: availableDrivers,
        onDuty: onTripDrivers,
      },
      trips: {
        total: totalTrips,
        completed: completedTrips,
        active: activeTrips,
        pending: pendingTrips,
      },
      financials: {
        totalFuelCost,
        totalMaintenanceCost,
        totalOtherExpenses,
        totalOperationalCost,
      },
      utilizationRate,
    };
  }

  static async getFleetUtilization(filters: ReportFilters = {}) {
    // This is utilized by the detailed Reports page table as well.
    // It returns the list of detailed vehicle reports based on filters.
    const vehicleWhere: any = {};
    if (filters.type) {
      vehicleWhere.type = { contains: filters.type, mode: 'insensitive' };
    }
    if (filters.status) {
      vehicleWhere.status = filters.status;
    }
    if (filters.region) {
      vehicleWhere.region = { equals: filters.region, mode: 'insensitive' };
    }

    const dateFilter: { gte?: Date; lte?: Date } = {};
    if (filters.startDate) dateFilter.gte = new Date(filters.startDate);
    if (filters.endDate) dateFilter.lte = new Date(filters.endDate);

    const vehicles = await prisma.vehicle.findMany({
      where: vehicleWhere,
      include: {
        trips: {
          where: filters.startDate || filters.endDate ? { createdAt: dateFilter } : {},
        },
        fuelLogs: {
          where: filters.startDate || filters.endDate ? { log_date: dateFilter } : {},
        },
      },
    });

    const reportItems = [];

    for (const v of vehicles) {
      // Calculate operational cost using helper
      const costs = await this.calculateVehicleOperationalCost(
        v.id,
        filters.startDate || filters.endDate ? dateFilter : {}
      );

      // Fuel Efficiency: total planned/actual distance / total fuel liters
      const totalLiters = v.fuelLogs.reduce((sum, log) => sum + log.liters, 0);
      
      // We calculate total distance of completed or active trips
      const totalDistance = v.trips
        .filter(t => t.status === 'Completed' || t.status === 'Dispatched')
        .reduce((sum, trip) => sum + (trip.actual_distance || trip.planned_distance || 0), 0);

      const fuelEfficiency = totalLiters > 0
        ? Math.round((totalDistance / totalLiters) * 10) / 10
        : 0;

      // Actual Revenue: sum of revenue of completed trips
      const completedTrips = v.trips.filter(t => t.status === 'Completed');
      const totalRevenue = completedTrips.reduce((sum, trip) => sum + (trip.revenue || 0), 0);

      // ROI %: (Revenue - Cost) / Acquisition Cost * 100
      const roi = v.acquisition_cost > 0
        ? Math.round(((totalRevenue - costs.total) / v.acquisition_cost) * 100 * 10) / 10
        : 0;

      reportItems.push({
        id: v.id,
        registration_number: v.registration_number,
        name: v.name,
        type: v.type,
        odometer: v.odometer,
        status: v.status,
        acquisition_cost: v.acquisition_cost,
        revenue: totalRevenue,
        fuelCost: costs.fuel,
        maintenanceCost: costs.maintenance,
        otherExpenses: costs.other,
        totalOperationalCost: costs.total,
        fuelEfficiency,
        roi,
        tripsCount: v.trips.length,
      });
    }

    return reportItems;
  }

  static async getExportCSV(filters: ReportFilters = {}) {
    const reportData = await this.getFleetUtilization(filters);

    let csvContent = 'ID,Registration Number,Name,Type,Odometer,Status,Acquisition Cost,Revenue,Fuel Cost,Maintenance Cost,Other Expenses,Total Operational Cost,Fuel Efficiency (km/L),ROI (%)\n';

    for (const v of reportData) {
      csvContent += `"${v.id}","${v.registration_number}","${v.name}","${v.type}",${v.odometer},"${v.status}",${v.acquisition_cost},${(v as any).revenue},${v.fuelCost},${v.maintenanceCost},${v.otherExpenses},${v.totalOperationalCost},${v.fuelEfficiency},${v.roi}\n`;
    }

    return csvContent;
  }
  static async getMonthlyOperationalCosts(months: number) {
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);
    
    const fuelByMonth = await prisma.fuelLog.groupBy({
      by: ['log_date'],
      _sum: { cost: true },
      where: { log_date: { gte: startDate } },
    });

    const maintByMonth = await prisma.maintenanceLog.groupBy({
      by: ['createdAt'],
      _sum: { cost: true },
      where: { createdAt: { gte: startDate }, status: 'Closed' },
    });

    const expenseByMonth = await prisma.expense.groupBy({
      by: ['expense_date'],
      _sum: { amount: true },
      where: { expense_date: { gte: startDate } },
    });

    const monthMap = new Map<string, { month: string; fuel: number; maintenance: number; other: number }>();

    const getMonthKey = (date: Date) => {
      const d = new Date(date);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    };

    fuelByMonth.forEach(f => {
      const key = getMonthKey(f.log_date);
      if (!monthMap.has(key)) monthMap.set(key, { month: key, fuel: 0, maintenance: 0, other: 0 });
      monthMap.get(key)!.fuel += Number(f._sum.cost || 0);
    });

    maintByMonth.forEach(m => {
      const key = getMonthKey(m.createdAt);
      if (!monthMap.has(key)) monthMap.set(key, { month: key, fuel: 0, maintenance: 0, other: 0 });
      monthMap.get(key)!.maintenance += Number(m._sum.cost || 0);
    });

    expenseByMonth.forEach(e => {
      const key = getMonthKey(e.expense_date);
      if (!monthMap.has(key)) monthMap.set(key, { month: key, fuel: 0, maintenance: 0, other: 0 });
      monthMap.get(key)!.other += Number(e._sum.amount || 0);
    });

    return Array.from(monthMap.values()).sort((a, b) => a.month.localeCompare(b.month));
  }
}
