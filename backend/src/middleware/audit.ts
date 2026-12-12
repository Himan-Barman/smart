import type { RequestHandler } from 'express';
import { prisma } from '../lib/prisma.js';

const MUTATIONS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

export const auditSuccessfulMutation: RequestHandler = (req, res, next) => {
  if (!MUTATIONS.has(req.method) || req.path.startsWith('/auth/')) return next();

  res.once('finish', () => {
    if (res.statusCode < 200 || res.statusCode >= 300 || !req.auth) return;
    const actor = req.auth;
    const module = req.path.split('/').filter(Boolean)[0] ?? 'system';
    void prisma.auditEvent.create({
      data: {
        actorId: actor.userId,
        actorName: actor.name,
        actorRole: actor.role.toUpperCase(),
        action: `${req.method} ${req.path}`.slice(0, 500),
        module: module.slice(0, 100),
        severity: req.method === 'DELETE' ? 'WARNING' : 'INFO',
      },
    }).catch((error) => console.error('Audit event write failed', error));
  });
  next();
};
