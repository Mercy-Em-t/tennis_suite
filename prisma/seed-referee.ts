import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run referee seed in production (NODE_ENV=production).');
  }

  const email = (process.env.SEED_REFEREE_EMAIL || 'ref@tmsavannah.com').toLowerCase();
  const password = process.env.SEED_REFEREE_PASSWORD || '12345678';
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      role: 'REFEREE',
    },
    create: {
      name: 'Test Referee',
      email,
      passwordHash,
      role: 'REFEREE',
    },
  });

  console.log(`Created/Updated user: ${user.email} with role ${user.role}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
