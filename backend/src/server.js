import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

app.listen(env.PORT, () => {
  const url = `http://localhost:${env.PORT}`;
  logger.info({ port: env.PORT, url }, 'KwanzaPay API a escutar');

  // Mensagem legível no terminal (o Pino em JSON não mostra o link de forma óbvia)
  console.log(`
  KwanzaPay API pronta
  → ${url}
  → ${url}/api/v1/health
`);
});
