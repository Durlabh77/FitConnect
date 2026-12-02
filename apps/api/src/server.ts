import { ConfigurationError } from '@fitconnect/shared';
import { createApp } from './app';
import { apiEnvironment, parseApiConfig } from './platform/config';
import { createDatabase } from './platform/database';
import { createLogger } from './platform/logger';
import { statusRepository } from './modules/system/repository';

async function start() {
  const config = parseApiConfig(apiEnvironment());
  const logger = createLogger(config.LOG_LEVEL);
  const database = createDatabase(config);
  const app = createApp(config, statusRepository(database), logger);
  const server = app.listen(
    config.API_PORT,
    config.APP_ENV === 'local' || config.APP_ENV === 'test' ? '127.0.0.1' : '0.0.0.0',
    () => {
      logger.info({ port: config.API_PORT }, 'FitConnect API listening');
    },
  );
  server.on('error', () => {
    logger.error('API listener failed');
    process.exitCode = 1;
  });
  let closing = false;
  const shutdown = () => {
    if (closing) return;
    closing = true;
    const deadline = setTimeout(() => process.exit(1), 10_000).unref();
    server.close(() => {
      void database.$disconnect().finally(() => {
        clearTimeout(deadline);
      });
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

void start().catch((error: unknown) => {
  console.error(error instanceof ConfigurationError ? error.message : 'API startup failed.');
  process.exitCode = 1;
});
