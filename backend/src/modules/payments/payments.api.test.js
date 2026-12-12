import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../../app.js';

function listen(serverApp) {
  return new Promise((resolve) => {
    const server = serverApp.listen(0, () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

test('POST /payments sem API key → 401', async () => {
  const { server, port } = await listen(app);
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 100 }),
    });
    assert.equal(response.status, 401);
    const body = await response.json();
    assert.equal(body.error.code, 'API_KEY_REQUIRED');
  } finally {
    server.close();
  }
});

test('POST /payments com chave inválida → 401', async () => {
  const { server, port } = await listen(app);
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/payments`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer sk_test_invalid_key_00000000000000000000',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount: 100 }),
    });
    assert.equal(response.status, 401);
    const body = await response.json();
    assert.equal(body.error.code, 'INVALID_API_KEY');
  } finally {
    server.close();
  }
});

test('GET /payments/methods responde lista sandbox', async () => {
  const { server, port } = await listen(app);
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/payments/methods`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.data[0].code, 'sandbox_simulate');
  } finally {
    server.close();
  }
});

test('GET /payments sem JWT → 401', async () => {
  const { server, port } = await listen(app);
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/payments`);
    assert.equal(response.status, 401);
  } finally {
    server.close();
  }
});
