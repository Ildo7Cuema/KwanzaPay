import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';

const router = Router();
const __dirname = dirname(fileURLToPath(import.meta.url));

function resolveOpenApiPath() {
  const candidates = [
    join(__dirname, '../../../../docs/openapi.yaml'),
    '/docs/openapi.yaml',
  ];
  return candidates.find((path) => existsSync(path));
}

function readOpenApiYaml() {
  const openApiPath = resolveOpenApiPath();
  if (!openApiPath) {
    const error = new Error('OpenAPI spec não encontrada.');
    error.statusCode = 404;
    error.code = 'OPENAPI_NOT_FOUND';
    throw error;
  }
  return readFileSync(openApiPath, 'utf8');
}

router.get('/openapi.yaml', (_req, res, next) => {
  try {
    res.type('text/yaml').send(readOpenApiYaml());
  } catch (error) {
    next(error);
  }
});

router.get('/openapi.json', (_req, res, next) => {
  try {
    const yaml = readOpenApiYaml();
    res.json({
      openapi: '3.0.3',
      info: {
        title: 'KwanzaPay API',
        version: '1.0.0',
        description: 'Spec completa em YAML — GET /api/v1/openapi.yaml',
      },
      externalDocs: {
        description: 'OpenAPI YAML',
        url: '/api/v1/openapi.yaml',
      },
      note: 'Use /api/v1/openapi.yaml para a especificação completa.',
      yaml_bytes: Buffer.byteLength(yaml, 'utf8'),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
