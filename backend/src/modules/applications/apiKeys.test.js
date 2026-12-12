import test from 'node:test';
import assert from 'node:assert/strict';
import { generateApiKeyPair, hashSecret } from './apiKeys.js';

test('gera pares sandbox com prefixos correctos', () => {
  const pair = generateApiKeyPair('sandbox');
  assert.match(pair.publicKey, /^pk_test_/);
  assert.match(pair.secretKey, /^sk_test_/);
  assert.equal(pair.secretHash, hashSecret(pair.secretKey));
});

test('gera pares live com prefixos correctos', () => {
  const pair = generateApiKeyPair('production');
  assert.match(pair.publicKey, /^pk_live_/);
  assert.match(pair.secretKey, /^sk_live_/);
});

test('hash é determinístico e sensível à chave', () => {
  const a = hashSecret('sk_test_abc');
  const b = hashSecret('sk_test_abc');
  const c = hashSecret('sk_test_abd');
  assert.equal(a, b);
  assert.notEqual(a, c);
});
