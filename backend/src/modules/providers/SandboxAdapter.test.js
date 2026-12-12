import test from 'node:test';
import assert from 'node:assert/strict';
import { SandboxAdapter } from './SandboxAdapter.js';

const adapter = new SandboxAdapter();

test('simula succeeded', async () => {
  const result = await adapter.createPayment({
    amount: 100,
    metadata: { simulate: 'succeeded' },
  });
  assert.equal(result.status, 'succeeded');
  assert.match(result.externalId, /^sbx_/);
});

test('simula failed', async () => {
  const result = await adapter.createPayment({
    amount: 100,
    metadata: { simulate: 'failed' },
  });
  assert.equal(result.status, 'failed');
});

test('simula pending por omissão', async () => {
  const result = await adapter.createPayment({ amount: 100, metadata: {} });
  assert.equal(result.status, 'pending');
});

test('lista métodos sandbox', async () => {
  const methods = await adapter.getAvailableMethods();
  assert.equal(methods[0].code, 'sandbox_simulate');
});
