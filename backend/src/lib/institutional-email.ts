import { z } from 'zod';

export const INSTITUTIONAL_EMAIL_DOMAIN = 'technoindiaeducation.com';

export const institutionalEmailSchema = z.string().trim().email().refine(
  (email) => email.toLowerCase().endsWith(`@${INSTITUTIONAL_EMAIL_DOMAIN}`),
  `Use your @${INSTITUTIONAL_EMAIL_DOMAIN} email address.`,
);
