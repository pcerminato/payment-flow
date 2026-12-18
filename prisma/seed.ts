import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Starting database seeding pipeline...');

  await prisma.user.deleteMany();
  await prisma.user.create({
    data: {
      id: '1f4c5965-24b9-49fe-b04c-2080a38f7a50',
      email: 'test.user@gmail.com',
      emailVerified: true,
      name: 'Test User',
    },
  });

  console.log('✅ Mock data successfully populated into PostgreSQL.');
}

main()
  .catch((e) => {
    console.error('❌ Error executing database seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
