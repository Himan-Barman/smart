import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const credentials = z
    .object({
      ADMIN_EMAIL: z.string().email(),
      ADMIN_PASSWORD: z.string().min(12),
    })
    .parse(process.env);
  const email = credentials.ADMIN_EMAIL.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== "ADMIN")
      throw new Error(
        "This email already belongs to a non-admin account. No changes made.",
      );
    console.log(
      "Administrator already exists. Account and password left unchanged.",
    );
    return;
  }
  await prisma.user.create({
    data: {
      name: "Campus Administrator",
      email,
      role: "ADMIN",
      department: "Administration",
      passwordHash: await bcrypt.hash(credentials.ADMIN_PASSWORD, 12),
    },
  });
  console.log(
    "Administrator created. Sign in with the full configured email address.",
  );
}

main()
  .catch(() => {
    console.error(
      "Admin setup failed. Check ADMIN_EMAIL, ADMIN_PASSWORD (at least 12 characters), and database connectivity.",
    );
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
