import type { RequestHandler } from 'express';
import { verifyAuthToken } from '../lib/jwt.js';
import { HttpError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';

type Role = 'admin' | 'teacher' | 'student';

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        name: string;
        department: string;
        email: string;
        role: Role;
        sessionCreatedAt: Date;
      };
    }
  }
}

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    next(new HttpError(401, 'Missing authorization token'));
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();

  let payload: ReturnType<typeof verifyAuthToken>;
  try {
    payload = verifyAuthToken(token);
  } catch {
    next(new HttpError(401, 'Invalid or expired token'));
    return;
  }

  try {
    if (!payload.sessionId) throw new HttpError(401, 'Session must be refreshed');
    const session = await prisma.authSession.findUnique({
      where: { id: payload.sessionId },
      include: { user: { select: { id: true, name: true, email: true, role: true, department: true } } },
    });
    if (
      !session || session.userId !== payload.sub || session.revokedAt ||
      session.expiresAt.getTime() <= Date.now() || !session.user
    ) throw new HttpError(401, 'Session expired');
    const storedRole = session.user.role.toUpperCase();
    if (!['ADMIN', 'TEACHER', 'FACULTY', 'STUDENT'].includes(storedRole)) {
      throw new HttpError(403, 'Account role is invalid');
    }
    const role: Role = storedRole === 'FACULTY' ? 'teacher' : storedRole.toLowerCase() as Role;
    req.auth = {
      userId: session.user.id,
      name: session.user.name,
      department: session.user.department,
      email: session.user.email,
      role,
      sessionCreatedAt: session.createdAt,
    };
    next();
  } catch (error) {
    next(error instanceof HttpError ? error : new HttpError(503, 'Account verification is temporarily unavailable'));
  }
};

export const requireRole = (...roles: Role[]): RequestHandler => {
  return (req, _res, next) => {
    if (!req.auth) {
      next(new HttpError(401, 'Unauthorized'));
      return;
    }

    if (!roles.includes(req.auth.role)) {
      next(new HttpError(403, 'Forbidden'));
      return;
    }

    next();
  };
};
