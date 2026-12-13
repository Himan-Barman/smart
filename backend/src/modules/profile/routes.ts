import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/async-handler.js';
import { HttpError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { serializer } from '../../lib/serializers.js';
import { requireAuth } from '../../middleware/auth.js';

export const profileRouter = Router();

profileRouter.use(requireAuth);

profileRouter.get(
  '/me',
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
    if (!user) {
      throw new HttpError(404, 'User not found');
    }

    res.json(serializer.user(user));
  }),
);

const updateSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  email: z.string().email().optional(),
  phone: z.string().trim().max(40).optional(),
  bio: z.string().trim().max(300).optional(),
  officeLocation: z.string().trim().max(120).optional(),
});

profileRouter.patch(
  '/me',
  asyncHandler(async (req, res) => {
    const payload = updateSchema.parse(req.body);

    if (Object.keys(payload).length === 0) {
      throw new HttpError(400, 'No changes provided');
    }

    const current = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
    if (!current) {
      throw new HttpError(404, 'User not found');
    }

    const nextEmail = payload.email?.toLowerCase();
    if (nextEmail && nextEmail !== current.email) {
      throw new HttpError(403, 'Institutional email changes must be verified by an administrator');
    }

    if (payload.officeLocation !== undefined && current.role === 'STUDENT') {
      throw new HttpError(403, 'Office location is available to faculty and administrators only');
    }

    const changes = {
      ...(payload.name ? { name: payload.name } : {}),
      ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
      ...(payload.bio !== undefined ? { bio: payload.bio } : {}),
      ...(payload.officeLocation !== undefined ? { officeLocation: payload.officeLocation } : {}),
    };
    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({ where: { id: req.auth!.userId }, data: changes });
      if (current.registeredPersonId) {
        await tx.registeredPerson.update({ where: { id: current.registeredPersonId }, data: {
          ...(payload.name ? { name: payload.name } : {}),
          ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
        } });
      }
      if (payload.name && current.role === 'TEACHER') {
        await tx.scheduleSlot.updateMany({ where: { facultyId: current.registeredPersonId ?? current.id }, data: { faculty: payload.name } });
      }
      return updated;
    });

    res.json(serializer.user(user));
  }),
);
