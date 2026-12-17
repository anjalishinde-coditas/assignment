import { PrismaClient } from '@prisma/client';
import { DEFAULT_WORKSPACE_ID } from '../src/index';

const prisma = new PrismaClient();

/** Starter catalogue so incidents can be declared locally. Admins manage it in M1. */
const SEED_SERVICES = ['Checkout API', 'Payments', 'Search', 'Notifications', 'Admin console'];

async function main() {
  const workspace = await prisma.workspace.upsert({
    where: { id: DEFAULT_WORKSPACE_ID },
    update: {},
    create: { id: DEFAULT_WORKSPACE_ID, name: 'Default workspace' },
  });
  console.log(`Seeded workspace "${workspace.name}" (${workspace.id})`);

  for (const name of SEED_SERVICES) {
    await prisma.service.upsert({
      where: { workspaceId_name: { workspaceId: workspace.id, name } },
      update: {},
      create: { workspaceId: workspace.id, name },
    });
  }
  console.log(`Seeded ${SEED_SERVICES.length} services`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
