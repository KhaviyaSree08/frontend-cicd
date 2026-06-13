const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL || "admin@campus.edu";
  const password = process.env.ADMIN_PASSWORD || "Admin@12345";
  const hashed = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { email },
    update: { role: "ADMIN", isBlocked: false },
    create: {
      name: "Campus Admin",
      email,
      password: hashed,
      phone: "9999999999",
      role: "ADMIN"
    }
  });

  console.log(`Admin ready: ${email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
