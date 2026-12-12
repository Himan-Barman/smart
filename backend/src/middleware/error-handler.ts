import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import type { Request, Response, NextFunction } from 'express';
import { HttpError } from '../lib/errors.js';
import { env } from '../config/env.js';

export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
  if (err instanceof ZodError) {
    const errors = err.flatten().fieldErrors;
    const firstMessage = Object.values(errors).flat()[0];
    res.status(400).json({ message: firstMessage ?? 'Please check the submitted fields.', errors });
    return;
  }
  if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
    res.status(400).json({ message: 'Invalid JSON request body' });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message });
    return;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({ message: 'A record with these details already exists.' });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({ message: 'Record not found.' });
      return;
    }
  }

  if (env.NODE_ENV !== 'production') {
    console.error(err);
  }

  if (err instanceof Error) {
    const message = env.NODE_ENV === 'production' ? 'Internal server error' : err.message;
    res.status(500).json({ message });
    return;
  }

  res.status(500).json({ message: 'Unexpected server error' });
};
