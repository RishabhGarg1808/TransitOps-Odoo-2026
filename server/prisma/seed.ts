import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Seed Drivers first so we can link them to Users
  const driversData = [
    { name: 'John Doe', license_number: 'DL-987654', license_category: 'Class A', license_expiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), contact_number: '+1234567890', safety_score: 95, status: 'Available' },
    { name: 'Jane Smith', license_number: 'DL-123456', license_category: 'Class B', license_expiry: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000), contact_number: '+1987654321', safety_score: 98, status: 'OnTrip' },
    { name: 'Bob Johnson', license_number: 'DL-654321', license_category: 'Class A', license_expiry: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), contact_number: '+1555123456', safety_score: 70, status: 'Suspended' },
    { name: 'Alice Expired', license_number: 'DL-111111', license_category: 'Class B', license_expiry: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), contact_number: '+1444111222', safety_score: 90, status: 'Available' },
  ];

  const seededDrivers: Record<string, string> = {};

  for (const d of driversData) {
    const existing = await prisma.driver.findFirst({
      where: { license_number: d.license_number },
    });

    let driver;
    if (existing) {
      driver = await prisma.driver.update({
        where: { id: existing.id },
        data: {
          name: d.name,
          license_category: d.license_category,
          license_expiry: d.license_expiry,
          contact_number: d.contact_number,
          safety_score: d.safety_score,
          status: d.status as any,
        },
      });
      console.log(`Updated driver: ${driver.name} (License: ${driver.license_number})`);
    } else {
      driver = await prisma.driver.create({
        data: {
          name: d.name,
          license_number: d.license_number,
          license_category: d.license_category,
          license_expiry: d.license_expiry,
          contact_number: d.contact_number,
          safety_score: d.safety_score,
          status: d.status as any,
        },
      });
      console.log(`Created driver: ${driver.name} (License: ${driver.license_number})`);
    }
    seededDrivers[d.license_number] = driver.id;
  }

  // 2. Seed Users (idempotently and linked)
  const roles: { email: string; role: Role; pass: string; driverId?: string }[] = [
    { email: 'manager@transitops.com', role: Role.fleet_manager, pass: 'manager123' },
    { email: 'driver@transitops.com', role: Role.driver, pass: 'driver123', driverId: seededDrivers['DL-987654'] },
    { email: 'safety@transitops.com', role: Role.safety_officer, pass: 'safety123' },
    { email: 'finance@transitops.com', role: Role.financial_analyst, pass: 'finance123' },
  ];

  for (const r of roles) {
    const password_hash = await bcrypt.hash(r.pass, 10);
    const user = await prisma.user.upsert({
      where: { email: r.email },
      update: { password_hash, role: r.role, driverId: r.driverId || null },
      create: { email: r.email, password_hash, role: r.role, driverId: r.driverId || null },
    });
    console.log(`Upserted user: ${user.email} with role ${user.role} linked to driverId ${user.driverId}`);
  }

  // 3. Seed Vehicles (idempotently)
  const vehicles = [
    { registration_number: 'AB-123-CD', name: 'Delivery Van 1', type: 'Van', max_load_capacity: 1000.0, odometer: 15000.0, acquisition_cost: 25000.0, status: 'Available' },
    { registration_number: 'EF-456-GH', name: 'Heavy Truck 1', type: 'Truck', max_load_capacity: 5000.0, odometer: 42000.0, acquisition_cost: 65000.0, status: 'OnTrip' },
    { registration_number: 'IJ-789-KL', name: 'Delivery Van 2', type: 'Van', max_load_capacity: 1200.0, odometer: 5000.0, acquisition_cost: 28000.0, status: 'InShop' },
    { registration_number: 'MN-012-OP', name: 'Old Cargo Truck', type: 'Truck', max_load_capacity: 4500.0, odometer: 180000.0, acquisition_cost: 55000.0, status: 'Retired' },
  ];

  for (const v of vehicles) {
    const vehicle = await prisma.vehicle.upsert({
      where: { registration_number: v.registration_number },
      update: {
        name: v.name,
        type: v.type,
        max_load_capacity: v.max_load_capacity,
        odometer: v.odometer,
        acquisition_cost: v.acquisition_cost,
        status: v.status as any,
      },
      create: {
        registration_number: v.registration_number,
        name: v.name,
        type: v.type,
        max_load_capacity: v.max_load_capacity,
        odometer: v.odometer,
        acquisition_cost: v.acquisition_cost,
        status: v.status as any,
      },
    });
    console.log(`Upserted vehicle: ${vehicle.registration_number} status ${vehicle.status}`);
  }

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
