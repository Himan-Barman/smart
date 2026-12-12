import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import type { AdmissionApplication } from '@prisma/client';
import { asyncHandler } from '../../lib/async-handler.js';
import { HttpError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { admissionRateLimiter } from '../../middleware/rate-limit.js';

export const admissionRouter = Router();

const mapApplication = (item: AdmissionApplication) => ({
  id: item.id, applicationNo: item.applicationNo, applicantName: item.applicantName,
  email: item.email, phone: item.phone, program: item.program, department: item.department,
  entranceScore: item.entranceScore, boardPercent: item.boardPercent,
  appliedDate: item.appliedDate.toISOString().slice(0, 10), category: item.category,
  status: item.status.toLowerCase(), notes: item.notes ?? undefined,
});

admissionRouter.get('/programs', asyncHandler(async (_req, res) => {
  const programs = await prisma.department.findMany({ select: { id: true, name: true, code: true, course: true }, orderBy: { name: 'asc' } });
  res.json(programs.filter((item) => item.course.trim()).map((item) => ({ id: item.id, department: item.name, program: item.course, code: item.code })));
}));

const applySchema = z.object({
  applicantName: z.string().trim().min(2).max(160),
  email: z.email().max(254).transform((value) => value.trim().toLowerCase()),
  phone: z.string().trim().regex(/^\+?[0-9][0-9\s-]{7,18}$/, 'Enter a valid contact number'),
  departmentId: z.string().trim().min(1),
  entranceScore: z.number().min(0).max(100),
  boardPercent: z.number().min(0).max(100),
  category: z.string().trim().max(80).default('Unspecified'),
});

admissionRouter.post('/apply', admissionRateLimiter, asyncHandler(async (req, res) => {
  const input = applySchema.parse(req.body);
  const program = await prisma.department.findUnique({ where: { id: input.departmentId } });
  if (!program || !program.course.trim()) throw new HttpError(400, 'Choose a current program');
  const intakeYear = new Date().getUTCFullYear();
  const duplicate = await prisma.admissionApplication.findUnique({
    where: { email_program_intakeYear: { email: input.email, program: program.course, intakeYear } },
  });
  if (duplicate) throw new HttpError(409, 'An application for this program and intake already exists. Contact the admissions office if you need to make a correction.');
  const created = await prisma.admissionApplication.create({ data: {
    applicationNo: `ADM-${intakeYear}-${randomBytes(4).toString('hex').toUpperCase()}`,
    applicantName: input.applicantName, email: input.email, phone: input.phone,
    program: program.course, department: program.name, entranceScore: input.entranceScore,
    boardPercent: input.boardPercent, category: input.category, intakeYear,
  } });
  res.status(201).json({ applicationNo: created.applicationNo });
}));

admissionRouter.use(requireAuth, requireRole('admin'));

admissionRouter.get('/', asyncHandler(async (_req, res) => {
  const applications = await prisma.admissionApplication.findMany({ orderBy: { appliedDate: 'desc' } });
  res.json(applications.map(mapApplication));
}));

admissionRouter.patch('/:id/status', asyncHandler(async (req, res) => {
  const input = z.object({ status: z.enum(['pending', 'approved', 'waitlisted', 'rejected']), notes: z.string().trim().max(5000).optional() }).parse(req.body);
  const application = await prisma.admissionApplication.findUnique({ where: { id: req.params.id } });
  if (!application) throw new HttpError(404, 'Application not found');
  const updated = await prisma.admissionApplication.update({ where: { id: application.id }, data: { status: input.status.toUpperCase(), ...(input.notes !== undefined ? { notes: input.notes } : {}) } });
  res.json(mapApplication(updated));
}));
