import { randomBytes } from 'node:crypto';

const QR_GRACE_MS = 5_000;
const QR_HISTORY_LIMIT = 6;

type QrSession = {
  currentQR: string;
  qrHistory: string | null;
  qrExpiresAt: Date | null;
  qrIntervalSeconds: number;
};

// An opaque 128-bit token keeps the QR small enough to scan from a classroom
// screen. The session ID is already supplied by the authenticated request.
export const createAttendanceQr = (issuedAt = Date.now()): string =>
  `SC1.${issuedAt.toString(36)}.${randomBytes(16).toString('base64url')}`;

export const attendanceQrIssuedAt = (code: string): number | null => {
  const current = /^SC1\.([0-9a-z]+)\.[A-Za-z0-9_-]{22}$/.exec(code);
  if (current) {
    const issuedAt = Number.parseInt(current[1], 36);
    return Number.isSafeInteger(issuedAt) ? issuedAt : null;
  }
  // Accept a QR shown immediately before a deployment until its normal expiry.
  const legacy = /^SMARTCAMPUS\|ATT\|[^|]+\|(\d{13})\|/.exec(code);
  return legacy ? Number(legacy[1]) : null;
};

export const appendAttendanceQrHistory = (history: string | null, code: string): string =>
  [...(history ? history.split(',').filter(Boolean) : []), code].slice(-QR_HISTORY_LIMIT).join(',');

export const isAttendanceQrValid = (session: QrSession, scannedCode: string, now = Date.now()): boolean => {
  if (scannedCode !== session.currentQR && !session.qrHistory?.split(',').includes(scannedCode)) return false;
  const issuedAt = attendanceQrIssuedAt(scannedCode);
  if (issuedAt !== null) return now <= issuedAt + session.qrIntervalSeconds * 1000 + QR_GRACE_MS;
  return scannedCode === session.currentQR && Boolean(session.qrExpiresAt && now <= session.qrExpiresAt.getTime() + QR_GRACE_MS);
};
