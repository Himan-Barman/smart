import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildOtpEmail } from '../src/lib/otp-email-template.js';

test('verification email displays the code, expiry, and academic identity in HTML and text', () => {
  const message = buildOtpEmail('123456', 'Asha Sen');
  for (const content of [message.html, message.text]) {
    assert.match(content, /123456/);
    assert.match(content, /10 minutes/);
    assert.match(content, /Techno India University/);
    assert.match(content, /Asha Sen/);
  }
  assert.match(message.html, /https:\/\/smartcampuss\.online/);
});

test('recipient name cannot inject HTML into verification email', () => {
  const message = buildOtpEmail('123456', '<script>alert("x")</script>');
  assert.doesNotMatch(message.html, /<script>/);
  assert.match(message.html, /&lt;script&gt;/);
});
