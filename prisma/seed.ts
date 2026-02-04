import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("admin123", 10);

  await prisma.user.upsert({
    where: { email: "admin@demo.com" },
    update: { passwordHash },
    create: {
      email: "admin@demo.com",
      passwordHash,
    },
  });

  const categories = ["Electrónica", "Hogar", "Ropa", "Accesorios"];

  for (const name of categories) {
    await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const catElectro = await prisma.category.findUnique({ where: { name: "Electrónica" } });
  const catHogar = await prisma.category.findUnique({ where: { name: "Hogar" } });

  if (!catElectro || !catHogar) {
    throw new Error("No se encontraron categorías base (Electrónica/Hogar)");
  }

  await prisma.product.upsert({
    where: { name: "Auriculares Bluetooth" },
    update: { price: 25000, stock: 12, categoryId: catElectro.id },
    create: {
      name: "Auriculares Bluetooth",
      price: 25000,
      stock: 12,
      categoryId: catElectro.id,
    },
  });

  await prisma.product.upsert({
    where: { name: "Lámpara de escritorio" },
    update: { price: 18000, stock: 6, categoryId: catHogar.id },
    create: {
      name: "Lámpara de escritorio",
      price: 18000,
      stock: 6,
      categoryId: catHogar.id,
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log("Seed OK");
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
