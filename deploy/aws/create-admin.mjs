import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
const db = new PrismaClient();
try {
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 16) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (16+ characters).');
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) { console.log('Account exists; no changes made.'); }
  else {
    await db.user.create({ data: { id: randomUUID(), name: 'Campus Administrator', email, role: 'ADMIN', department: 'Administration', passwordHash: await bcrypt.hash(password, 12) } });
    console.log('Administrator created.');
  }
} finally { await db.$disconnect(); }
