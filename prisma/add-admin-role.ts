import "dotenv/config";
import { prisma } from "../lib/prisma";

async function main() {
  const role = await prisma.role.upsert({
    where: { role_name: "Admin" },
    update: {},
    create: { role_name: "Admin" },
  });

  console.log("Admin role ID:", role.id);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());