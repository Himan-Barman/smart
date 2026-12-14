import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  appendAttendanceQrHistory,
  attendanceQrIssuedAt,
  createAttendanceQr,
  isAttendanceQrValid,
} from '../src/lib/attendance-qr.js';

test('a classroom QR is compact, unique, and scoped by its issued time', () => {
  const issuedAt = Date.UTC(2026, 11, 14, 3, 40);
  const code = createAttendanceQr(issuedAt);
  assert.ok(code.length <= 40);
  assert.notEqual(code, createAttendanceQr(issuedAt));
  assert.equal(attendanceQrIssuedAt(code), issuedAt);

  const session = { currentQR: code, qrHistory: code, qrExpiresAt: new Date(issuedAt + 20_000), qrIntervalSeconds: 20 };
  assert.equal(isAttendanceQrValid(session, code, issuedAt + 24_999), true);
  assert.equal(isAttendanceQrValid(session, code, issuedAt + 25_001), false);
  assert.equal(isAttendanceQrValid(session, createAttendanceQr(issuedAt), issuedAt + 1_000), false);
});

test('rotation retains only a small history and never extends an old QR lifetime', () => {
  const started = Date.UTC(2026, 11, 14, 3, 40);
  const codes = Array.from({ length: 8 }, (_, index) => createAttendanceQr(started + index * 20_000));
  const history = codes.reduce((stored, code) => appendAttendanceQrHistory(stored, code), null as string | null);
  assert.deepEqual(history.split(','), codes.slice(-6));
  const session = { currentQR: codes[7], qrHistory: history, qrExpiresAt: new Date(started + 160_000), qrIntervalSeconds: 20 };
  assert.equal(isAttendanceQrValid(session, codes[6], started + 141_000), true);
  assert.equal(isAttendanceQrValid(session, codes[6], started + 146_000), false);
});

test('a QR issued before deployment remains valid only until its normal expiry', () => {
  const issuedAt = Date.UTC(2026, 11, 14, 3, 40);
  const legacy = `SMARTCAMPUS|ATT|session-1|${issuedAt}|00000000-0000-4000-8000-000000000000`;
  const session = { currentQR: legacy, qrHistory: legacy, qrExpiresAt: new Date(issuedAt + 10_000), qrIntervalSeconds: 10 };
  assert.equal(isAttendanceQrValid(session, legacy, issuedAt + 14_000), true);
  assert.equal(isAttendanceQrValid(session, legacy, issuedAt + 16_000), false);
});
