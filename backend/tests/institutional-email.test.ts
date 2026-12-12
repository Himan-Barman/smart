import { test } from 'node:test';
import assert from 'node:assert/strict';
import { institutionalEmailSchema } from '../src/lib/institutional-email.js';

test('campus registration accepts only the exact institutional email domain', () => {
  assert.equal(institutionalEmailSchema.parse('student@technoindiaeducation.com'), 'student@technoindiaeducation.com');
  assert.equal(institutionalEmailSchema.parse('FACULTY@TECHNOINDIAEDUCATION.COM'), 'FACULTY@TECHNOINDIAEDUCATION.COM');
  for (const email of ['student@gmail.com', 'student@technoindiaeducation.com.evil.test', 'student@sub.technoindiaeducation.com']) {
    assert.equal(institutionalEmailSchema.safeParse(email).success, false);
  }
});
