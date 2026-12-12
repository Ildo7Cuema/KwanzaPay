import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapStatusToWebhookEvent,
  signPayload,
  verifyWebhookSignature,
} from './webhook.service.js';

test('mapeia estados para eventos de webhook', () => {
  assert.equal(mapStatusToWebhookEvent('succeeded'), 'payment.succeeded');
  assert.equal(mapStatusToWebhookEvent('failed'), 'payment.failed');
  assert.equal(mapStatusToWebhookEvent('processing'), null);
});

test('assinatura HMAC é verificável', () => {
  const secret = 'kwanzapay_test_secret';
  const timestamp = '1700000000';
  const body = '{"type":"payment.succeeded"}';
  const signature = signPayload(secret, timestamp, body);
  assert.equal(verifyWebhookSignature(secret, timestamp, body, signature), true);
  assert.equal(verifyWebhookSignature(secret, timestamp, body, 'bad'), false);
  assert.equal(verifyWebhookSignature('other', timestamp, body, signature), false);
});
