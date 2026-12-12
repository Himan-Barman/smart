import { Resend } from 'resend';
import { env } from '../config/env.js';
import { HttpError } from './errors.js';

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const FROM_EMAIL = process.env.EMAIL_FROM || 'Smart Campus <no-reply@smartcampuss.online>';

/**
 * Builds a premium branded HTML email for OTP delivery.
 */
function buildOtpEmailHtml(code: string, name: string): string {
  const digits = code.split('');
  const digitCells = digits
    .map(
      (d) =>
        `<td style="width:44px;height:52px;text-align:center;vertical-align:middle;font-size:26px;font-weight:800;color:#6C5DD3;font-family:'Courier New',monospace;background:#f3f0ff;border:2px solid #e0d9ff;border-radius:10px;letter-spacing:0;">${d}</td>`,
    )
    .join('<td style="width:6px;"></td>');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>Smart Campus Verification</title>
  <!--[if mso]>
  <style>table,td{font-family:Arial,sans-serif!important;}</style>
  <![endif]-->
</head>
<body style="margin:0;padding:0;background:#eef0f6;font-family:'Segoe UI','Helvetica Neue',Roboto,Arial,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <!-- Preheader (hidden in inbox preview) -->
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">
    Your Smart Campus verification code is ${code} — valid for 10 minutes.
  </div>

  <!-- Outer wrapper -->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0f6;">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <!-- Card -->
        <table role="presentation" width="460" cellpadding="0" cellspacing="0" style="max-width:460px;width:100%;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 8px 40px rgba(108,93,211,0.10),0 2px 8px rgba(0,0,0,0.04);">

          <!-- ━━━ Gradient Header ━━━ -->
          <tr>
            <td style="background:linear-gradient(135deg,#6C5DD3 0%,#9B8AFF 55%,#9BC6FA 100%);padding:36px 32px 28px;text-align:center;">
              <!-- Logo mark -->
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 14px;">
                <tr>
                  <td style="width:52px;height:52px;background:rgba(255,255,255,0.18);border-radius:14px;text-align:center;vertical-align:middle;border:1px solid rgba(255,255,255,0.12);">
                    <span style="font-size:26px;line-height:52px;">🎓</span>
                  </td>
                </tr>
              </table>
              <h1 style="color:#ffffff;font-size:24px;margin:0 0 4px;font-weight:800;letter-spacing:-0.5px;">Smart Campus</h1>
              <p style="color:rgba(255,255,255,0.80);font-size:13px;margin:0;font-weight:500;letter-spacing:0.5px;">IDENTITY VERIFICATION</p>
            </td>
          </tr>

          <!-- ━━━ Body ━━━ -->
          <tr>
            <td style="padding:32px 32px 8px;">
              <p style="color:#1f2937;font-size:16px;margin:0 0 6px;font-weight:700;">
                Hello, ${name} 👋
              </p>
              <p style="color:#6b7280;font-size:14px;line-height:1.7;margin:0 0 28px;">
                We received a request to verify your identity. Enter the code below in the Smart Campus app to continue your registration.
              </p>

              <!-- OTP Digits -->
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 24px;">
                <tr>
                  ${digitCells}
                </tr>
              </table>

              <!-- Timer badge -->
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 28px;">
                <tr>
                  <td style="background:#fef3c7;border:1px solid #fde68a;border-radius:20px;padding:6px 16px;">
                    <span style="font-size:12px;font-weight:700;color:#92400e;">⏱ Expires in 10 minutes</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ━━━ Divider ━━━ -->
          <tr>
            <td style="padding:0 32px;">
              <div style="border-top:1px solid #f3f4f6;"></div>
            </td>
          </tr>

          <!-- ━━━ Security Notice ━━━ -->
          <tr>
            <td style="padding:20px 32px 28px;">
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td style="width:36px;vertical-align:top;padding-right:12px;">
                    <div style="width:32px;height:32px;background:#ecfdf5;border-radius:8px;text-align:center;line-height:32px;">
                      <span style="font-size:16px;">🔒</span>
                    </div>
                  </td>
                  <td style="vertical-align:top;">
                    <p style="color:#374151;font-size:12px;font-weight:700;margin:0 0 2px;">Security Notice</p>
                    <p style="color:#9ca3af;font-size:11px;line-height:1.6;margin:0;">
                      If you didn't request this code, please ignore this email. Never share your OTP with anyone — Smart Campus staff will never ask for it.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ━━━ Footer ━━━ -->
          <tr>
            <td style="background:#f9fafb;padding:18px 32px;text-align:center;border-top:1px solid #f3f4f6;">
              <p style="color:#9ca3af;font-size:11px;margin:0 0 4px;font-weight:600;">
                © ${new Date().getFullYear()} Smart Campus · Techno India Education
              </p>
              <p style="color:#c4c8d0;font-size:10px;margin:0;">
                This is an automated message — please do not reply to this email.
              </p>
            </td>
          </tr>

        </table>
        <!-- /Card -->

      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Sends an OTP verification email using Resend.
 * In development without an API key, it logs the OTP to console instead.
 */
export async function sendOtpEmail(to: string, code: string, name: string): Promise<void> {
  if (!resend) {
    if (env.NODE_ENV === 'production') {
      throw new HttpError(503, 'Verification email is temporarily unavailable. Please contact the administrator.');
    }
    console.log(`[DEV] OTP for ${to}: ${code}`);
    return;
  }

  const { error } = await resend.emails.send({
    from: FROM_EMAIL,
    to,
    subject: `${code} — Your Smart Campus Verification Code`,
    html: buildOtpEmailHtml(code, name),
  });

  if (error) {
    console.error('[Email] Failed to send OTP:', error);
    throw new HttpError(503, 'Verification email could not be sent. Please try again shortly.');
  }
}
