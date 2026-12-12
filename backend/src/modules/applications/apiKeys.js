import { createHash, randomBytes } from 'node:crypto';

export function hashSecret(secret) {
  return createHash('sha256').update(secret).digest('hex');
}

export function generateApiKeyPair(environment) {
  const isSandbox = environment === 'sandbox';
  const publicPrefix = isSandbox ? 'pk_test_' : 'pk_live_';
  const secretPrefix = isSandbox ? 'sk_test_' : 'sk_live_';

  const publicKey = `${publicPrefix}${randomBytes(24).toString('hex')}`;
  const secretKey = `${secretPrefix}${randomBytes(32).toString('hex')}`;

  return {
    publicKey,
    secretKey,
    publicPrefix: publicKey.slice(0, 12),
    secretPrefix: secretKey.slice(0, 12),
    secretHash: hashSecret(secretKey),
  };
}
