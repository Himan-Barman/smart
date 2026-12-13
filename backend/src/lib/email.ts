import { Resend } from 'resend';
import { env } from '../config/env.js';
import { HttpError } from './errors.js';

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
const fromEmail = env.EMAIL_FROM || 'Smart Campus <no-reply@smartcampuss.online>';
const campusUrl = 'https://smartcampuss.online';

const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character] || character);

export const buildOtpEmail = (code: string, name: string): { html: string; text: string } => {
  const displayName = name.replace(/\s+/g, ' ').trim().slice(0, 80) || 'student';
  const safeName = escapeHtml(displayName);
  const safeCode = escapeHtml(code);
  const year = new Date().getFullYear();
  const text = `Smart Campus UMS | Techno India University, Kolkata\n\nHello ${displayName},\n\nYour account verification code is ${code}. Enter it on the Smart Campus verification page to continue. This code expires in 10 minutes.\n\nIf you did not request this code, you can safely ignore this email. Do not share the code with anyone. University staff will never ask you to disclose it.\n\nOpen Smart Campus: ${campusUrl}\n\nSmart Campus UMS\nTechno India University, Kolkata\nThis is an automated email. Please do not reply.`;

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>Your Smart Campus verification code</title></head>
<body style="margin:0;padding:0;background:#f3f5f2;color:#21342e;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Verify your Smart Campus account with a one-time code, valid for 10 minutes.</div>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;background:#f3f5f2;"><tr><td align="center" style="padding:36px 14px;">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:separate;max-width:560px;background:#ffffff;border:1px solid #dbe4dd;border-radius:16px;overflow:hidden;">
<tr><td style="background:#163c32;padding:26px 32px;color:#ffffff;">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td style="vertical-align:middle;width:44px;"><div style="width:38px;height:38px;border:1px solid #a9c9b8;border-radius:10px;text-align:center;line-height:38px;font-family:Georgia,serif;font-weight:bold;font-size:22px;color:#e6f4eb;">S</div></td><td style="vertical-align:middle;"><div style="font-size:18px;font-weight:700;line-height:1.25;">Smart Campus UMS</div><div style="font-size:11px;color:#c4ded0;letter-spacing:.04em;padding-top:3px;">TECHNO INDIA UNIVERSITY · KOLKATA</div></td></tr></table>
</td></tr>
<tr><td style="padding:34px 32px 24px;">
<div style="font-size:11px;font-weight:700;letter-spacing:.12em;color:#39715c;text-transform:uppercase;margin-bottom:12px;">Account verification</div>
<h1 style="margin:0 0 18px;font-size:27px;line-height:1.2;font-weight:700;color:#172e26;">Confirm your email address</h1>
<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#344a40;">Hello ${safeName},</p>
<p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#344a40;">Use the one-time code below on the Smart Campus verification page to continue setting up your account.</p>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:separate;background:#edf5ef;border:1px solid #c9dfce;border-radius:12px;"><tr><td align="center" style="padding:22px 12px;">
<div style="font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#4c6d59;margin-bottom:10px;">Your verification code</div>
<div style="font-family:'Courier New',Courier,monospace;font-size:32px;line-height:1.2;font-weight:700;letter-spacing:.25em;color:#173e32;">${safeCode}</div>
</td></tr></table>
<p style="margin:14px 0 24px;font-size:13px;line-height:1.55;color:#596b60;text-align:center;">This code expires in <strong>10 minutes</strong>.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate;"><tr><td bgcolor="#214c3d" style="border-radius:8px;"><a href="${campusUrl}" style="display:inline-block;padding:12px 20px;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;">Open Smart Campus</a></td></tr></table>
<div style="height:1px;background:#e5ebe5;margin:28px 0 22px;"></div>
<h2 style="margin:0 0 7px;font-size:14px;color:#213d30;">Keep your account secure</h2>
<p style="margin:0;font-size:13px;line-height:1.6;color:#596b60;">If you did not request this code, you can ignore this email. Never share your code with anyone. University staff will never ask for it.</p>
</td></tr>
<tr><td style="padding:20px 32px;background:#f8faf8;border-top:1px solid #e5ebe5;"><p style="margin:0 0 5px;font-size:12px;font-weight:700;color:#395748;">Smart Campus UMS</p><p style="margin:0 0 10px;font-size:12px;color:#66786c;">Techno India University, Kolkata</p><p style="margin:0;font-size:11px;line-height:1.5;color:#78897c;">© ${year} Smart Campus. This is an automated message. Please do not reply.</p></td></tr>
</table></td></tr></table></body></html>`;
  return { html, text };
};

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
