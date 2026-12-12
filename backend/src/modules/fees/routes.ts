import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import type { FeeInvoice } from '@prisma/client';
import { asyncHandler } from '../../lib/async-handler.js';
import { HttpError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';

export const feeRouter = Router();
feeRouter.use(requireAuth);

const toDate = (value: string): Date => {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new HttpError(400, 'Invalid due date');
  return date;
};
const dateText = (date: Date | null): string | undefined => date?.toISOString().slice(0, 10);
const mapFee = (fee: FeeInvoice) => {
  const overdue = fee.status !== 'PAID' && fee.dueDate.getTime() + 24 * 60 * 60 * 1000 <= Date.now();
  return {
    id: fee.id, studentId: fee.studentId, studentName: fee.studentName,
    enrollmentNo: fee.enrollmentNo, department: fee.department, course: fee.course,
    semester: fee.semester, term: fee.term, tuitionFee: fee.tuitionFee, labFee: fee.labFee,
    examFee: fee.examFee, libraryFee: fee.libraryFee, totalAmount: fee.totalAmount,
    paidAmount: fee.paidAmount, dueDate: dateText(fee.dueDate), paidDate: dateText(fee.paidDate),
    receiptNo: fee.receiptNo ?? undefined, paymentReference: fee.paymentReference ?? undefined,
    status: overdue ? 'overdue' : fee.status.toLowerCase(),
  };
};

feeRouter.get('/', asyncHandler(async (req, res) => {
  if (req.auth!.role === 'teacher') return res.json([]);
  const student = req.auth!.role === 'student'
    ? await prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { registeredPersonId: true } })
    : null;
  const fees = await prisma.feeInvoice.findMany({
    where: req.auth!.role === 'admin' ? undefined : { studentId: student?.registeredPersonId ?? req.auth!.userId },
    orderBy: { createdAt: 'desc' },
  });
  res.json(fees.map(mapFee));
}));

const invoiceSchema = z.object({
  studentId: z.string().trim().min(1),
  term: z.string().trim().min(1).max(160),
  tuitionFee: z.number().int().min(0).max(10_000_000),
  labFee: z.number().int().min(0).max(10_000_000),
  examFee: z.number().int().min(0).max(10_000_000),
  libraryFee: z.number().int().min(0).max(10_000_000),
  dueDate: z.iso.date(),
});

feeRouter.post('/', requireRole('admin'), asyncHandler(async (req, res) => {
  const input = invoiceSchema.parse(req.body);
  const student = await prisma.registeredPerson.findUnique({ where: { id: input.studentId } });
  if (!student || student.role.toUpperCase() !== 'STUDENT') throw new HttpError(404, 'Student is not in the university directory');
  if (!student.semester || !student.enrollmentNo) throw new HttpError(400, 'Complete the student academic profile before issuing an invoice');
  const totalAmount = input.tuitionFee + input.labFee + input.examFee + input.libraryFee;
  if (totalAmount <= 0) throw new HttpError(400, 'Invoice total must be greater than zero');
  const duplicate = await prisma.feeInvoice.findUnique({ where: { studentId_term: { studentId: student.id, term: input.term } } });
  if (duplicate) throw new HttpError(409, 'An invoice for this student and term already exists');
  const fee = await prisma.feeInvoice.create({
    data: {
      studentId: student.id, studentName: student.name, enrollmentNo: student.enrollmentNo,
      department: student.department, course: student.course ?? '', semester: student.semester,
      term: input.term, tuitionFee: input.tuitionFee, labFee: input.labFee,
      examFee: input.examFee, libraryFee: input.libraryFee, totalAmount, dueDate: toDate(input.dueDate),
    },
  });
  res.status(201).json(mapFee(fee));
}));

feeRouter.post('/:id/settle', requireRole('admin'), asyncHandler(async (req, res) => {
  const input = z.object({ paymentReference: z.string().trim().min(4).max(120) }).parse(req.body);
  const fee = await prisma.feeInvoice.findUnique({ where: { id: req.params.id } });
  if (!fee) throw new HttpError(404, 'Invoice not found');
  if (fee.status === 'PAID') throw new HttpError(409, 'Invoice is already settled');
  const duplicate = await prisma.feeInvoice.findUnique({ where: { paymentReference: input.paymentReference } });
  if (duplicate) throw new HttpError(409, 'Payment reference has already been used');
  const now = new Date();
  const result = await prisma.feeInvoice.updateMany({
    where: { id: fee.id, status: { not: 'PAID' } },
    data: {
      paidAmount: fee.totalAmount, paidDate: now, status: 'PAID',
      paymentReference: input.paymentReference,
      receiptNo: `RCP-${now.getUTCFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`,
    },
  });
  if (result.count === 0) throw new HttpError(409, 'Invoice was already settled');
  const updated = await prisma.feeInvoice.findUniqueOrThrow({ where: { id: fee.id } });
  res.json(mapFee(updated));
}));
