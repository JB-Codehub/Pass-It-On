import { NestFactory } from '@nestjs/core';
import { Logger as NestLogger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Logger as PinoNestLogger, PinoLogger } from 'nestjs-pino';

import { AppModule } from './app.module';
import type { EnvironmentVariables } from './config/environment';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  // Replace the default NestJS logger with Pino.
  app.useLogger(app.get<PinoNestLogger>(PinoNestLogger));

  // Resolve PinoLogger for structured application logs.
  const logger = await app.resolve(PinoLogger);

  logger.setContext('Bootstrap');

  const configService =
    app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);

  const port = configService.getOrThrow('PORT', {
    infer: true,
  });

  const corsOrigins = configService.getOrThrow('CORS_ORIGINS', { infer: true });

  app.enableCors({
    origin: corsOrigins,
  });

  await app.listen(port, '0.0.0.0');

  logger.info({ port }, 'Server is running');

  // Temporary logging tests.
  logger.trace('Testing trace logging');
  logger.debug('Testing debug logging');
  logger.info('Testing information logging');
  logger.warn('Testing warning logging');
  logger.error('Testing error logging');

  logger.fatal({ password: 'dummy-test-password' }, 'Testing fatal logging');

  logger.info(
    {
      password: 'dummy-test-password',
      accessToken: 'dummy-test-token',
      otp: '123456',
    },
    'Testing sensitive data redaction',
  );
}

void bootstrap().catch(() => {
  NestLogger.error('Application startup failed', 'Bootstrap');

  process.exit(1);
});
