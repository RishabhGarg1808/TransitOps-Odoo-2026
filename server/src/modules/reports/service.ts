import { prisma } from '../../lib/prisma.js';

export class ReportsService {
  static async getDashboard() {
    // 1. Vehicle counts by status
    const vehicles = await prisma.vehicle.findMany();
    const totalVehicles = vehicles.length;
    const availableVehicles = vehicles.filter(v => v.status === 'Available').length;
    const onTripVehicles = vehicles.filter(v => v.status === 'OnTrip').length;
    const inShopVehicles = vehicles.filter(v => v.status === 'InShop').length;

    // 2. Driver counts by status
    const drivers = await prisma.driver.findMany();
    const totalDrivers = drivers.length;
    const availableDrivers = drivers.filter(d => d.status === 'Available').length;

    // 3. Trips counts
    const trips = await prisma.trip.findMany();
    const totalTrips = trips.length;
    const completedTrips = trips.filter(t => t.status === 'Completed').length;
    const activeTrips = trips.filter(t => t.status === 'Dispatched').length;

    // 4. Financial Calculations
    // Total maintenance cost
    const maintenanceCosts = await prisma.maintenanceLog.aggregate({
      _sum: { cost: true },
    });
    const totalMaintenanceCost = maintenanceCosts._sum.cost || 0;

    // Total fuel cost
    const fuelCosts = await prisma.fuelLog.aggregate({
      _sum: { cost: true },
    });
    const totalFuelCost = fuelCosts._sum.cost || 0;

    // Total other expenses
    const otherExpenses = await prisma.expense.aggregate({
      _sum: { amount: true },
    });
    const totalOtherExpenses = otherExpenses._sum.amount || 0;

    const totalOperationalCost = totalFuelCost + totalMaintenanceCost + totalOtherExpenses;

    return {
      vehicles: {
        total: totalVehicles,
        available: availableVehicles,
        onTrip: onTripVehicles,
        inShop: inShopVehicles,
      },
      drivers: {
        total: totalDrivers,
        available: availableDrivers,
      },
      trips: {
        total: totalTrips,
        completed: completedTrips,
        active: activeTrips,
      },
      financials: {
        totalFuelCost,
        totalMaintenanceCost,
        totalOtherExpenses,
        totalOperationalCost,
      },
    };
  }

  static async getFleetUtilization() {
    const vehicles = await prisma.vehicle.findMany();
    if (vehicles.length === 0) return { utilizationRate: 0 };

    const onTripCount = vehicles.filter(v => v.status === 'OnTrip').length;
    const utilizationRate = (onTripCount / vehicles.length) * 100;

    return {
      totalVehicles: vehicles.length,
      onTripVehicles: onTripCount,
      utilizationRate: Math.round(utilizationRate * 100) / 100,
    };
  }

  static async getExportCSV() {
    const vehicles = await prisma.vehicle.findMany({
      include: {
        maintenanceLogs: true,
        fuelLogs: true,
        expenses: true,
      },
    });

    let csvContent = 'ID,Registration Number,Name,Type,Odometer,Status,Fuel Cost,Maintenance Cost,Other Expenses,Total Operational Cost\n';

    for (const v of vehicles) {
      const fuelCost = v.fuelLogs.reduce((acc, log) => acc + log.cost, 0);
      const maintCost = v.maintenanceLogs.reduce((acc, log) => acc + log.cost, 0);
      const otherCost = v.expenses.reduce((acc, log) => acc + log.amount, 0);
      const totalCost = fuelCost + maintCost + otherCost;

      csvContent += `"${v.id}","${v.registration_number}","${v.name}","${v.type}",${v.odometer},"${v.status}",${fuelCost},${maintCost},${otherCost},${totalCost}\n`;
    }

    return csvContent;
  }
}
