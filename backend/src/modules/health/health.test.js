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

test('GET /api/v1/health responde ok', async () => {
  const { server, port } = await listen(app);
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/health`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.status, 'ok');
    assert.equal(body.data.service, 'kwanzapay-api');
  } finally {
    server.close();
  }
});

test('GET /api/v1/health/live responde alive', async () => {
  const { server, port } = await listen(app);
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/health/live`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.status, 'alive');
  } finally {
    server.close();
  }
});
