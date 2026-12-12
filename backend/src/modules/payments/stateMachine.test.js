import test from 'node:test';
import assert from 'node:assert/strict';
import { assertTransition, canTransition } from './stateMachine.js';

test('permite created → processing', () => {
  assert.equal(canTransition('created', 'processing'), true);
  assert.doesNotThrow(() => assertTransition('created', 'processing'));
});

test('bloqueia succeeded → pending', () => {
  assert.equal(canTransition('succeeded', 'pending'), false);
  assert.throws(
    () => assertTransition('succeeded', 'pending'),
    (err) => err.code === 'INVALID_STATE_TRANSITION',
  );
});

test('idempotente quando estado não muda', () => {
  assert.doesNotThrow(() => assertTransition('pending', 'pending'));
});
