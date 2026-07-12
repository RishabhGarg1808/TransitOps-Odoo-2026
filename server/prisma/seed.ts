import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Clean existing users
  await prisma.user.deleteMany({});
  
  const roles: { email: string; role: Role; pass: string }[] = [
    { email: 'manager@transitops.com', role: Role.fleet_manager, pass: 'manager123' },
    { email: 'driver@transitops.com', role: Role.driver, pass: 'driver123' },
    { email: 'safety@transitops.com', role: Role.safety_officer, pass: 'safety123' },
    { email: 'finance@transitops.com', role: Role.financial_analyst, pass: 'finance123' },
  ];

  for (const r of roles) {
    const password_hash = await bcrypt.hash(r.pass, 10);
    const user = await prisma.user.create({
      data: {
        email: r.email,
        role: r.role,
        password_hash,
      },
    });
    console.log(`Created user: ${user.email} with role ${user.role}`);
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
