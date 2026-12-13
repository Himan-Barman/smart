import rateLimit, { type Options } from 'express-rate-limit';

type JsonRateLimitOptions = Partial<Options> & {
  clientMessage: string;
};

const createJsonRateLimiter = ({ clientMessage, ...options }: JsonRateLimitOptions) =>
  rateLimit({
    ...options,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res, _next, optionsUsed) => {
      res.status(optionsUsed.statusCode).json({ message: clientMessage });
    },
  });

export const apiRateLimiter = createJsonRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 3000,
  skip: (req) => req.originalUrl.startsWith('/api/v1/auth/'),
  clientMessage: 'Too many requests. Please wait a moment and try again.',
});

export const loginRateLimiter = createJsonRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 40,
  skipSuccessfulRequests: true,
  clientMessage: 'Too many login attempts. Please wait a few minutes and try again.',
});

export const refreshRateLimiter = createJsonRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 600,
  skipSuccessfulRequests: true,
  clientMessage: 'Too many session refresh attempts. Please wait a moment and try again.',
});

export const signupRateLimiter = createJsonRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 20,
  clientMessage: 'Too many activation attempts. Please wait a few minutes and try again.',
});

export const admissionRateLimiter = createJsonRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 8,
  clientMessage: 'Too many applications from this connection. Please try again later.',
});

export const attendanceScanRateLimiter = createJsonRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  keyGenerator: (req) => req.auth!.userId,
  clientMessage: 'Too many QR scans. Please wait a minute and try again.',
});
