import { Resend } from 'resend';
import { env } from '../config/env.js';
import { HttpError } from './errors.js';
import { buildOtpEmail } from './otp-email-template.js';

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
const fromEmail = env.EMAIL_FROM || 'Smart Campus <no-reply@smartcampuss.online>';

export async function sendOtpEmail(to: string, code: string, name: string): Promise<void> {
  if (!resend) {
    if (env.NODE_ENV === 'production') {
      throw new HttpError(503, 'Verification email is temporarily unavailable. Please contact the administrator.');
    }
    console.log(`[DEV] OTP for ${to}: ${code}`);
    return;
  }

  const content = buildOtpEmail(code, name);
  const { error } = await resend.emails.send({
    from: fromEmail,
    to,
    subject: 'Verify your Smart Campus account',
    html: content.html,
    text: content.text,
  });
  if (error) {
    console.error('[Email] Failed to send OTP:', error);
    throw new HttpError(503, 'Verification email could not be sent. Please try again shortly.');
  }
}
