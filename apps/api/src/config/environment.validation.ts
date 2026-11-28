import type { EnvironmentVariables } from './environment';

export function validateEnvironment(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const nodeEnv = config.NODE_ENV ?? 'development';

  if (
    nodeEnv !== 'development' &&
    nodeEnv !== 'test' &&
    nodeEnv !== 'production'
  ) {
    throw new Error('Invalid NODE_ENV');
  }
  const rawPort = config.PORT ?? '3001';

  if (typeof rawPort !== 'string' && typeof rawPort !== 'number') {
    throw new Error('Invalid PORT');
  }

  const port = Number(rawPort);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  const rawOrigins =
    config.CORS_ORIGINS ??
    (nodeEnv === 'production' ? '' : 'http://localhost:3000');

  if (typeof rawOrigins !== 'string') {
    throw new Error('Invalid CORS_ORIGINS');
  }

  const corsOrigins = [
    ...new Set(
      rawOrigins
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  ];

  if (corsOrigins.length === 0) {
    throw new Error('At least one CORS origin must be configured');
  }

  for (const origin of corsOrigins) {
    let url: URL;

    try {
      url = new URL(origin);
    } catch {
      throw new Error('CORS_ORIGINS contains an invalid URL');
    }

    if (!['http:', 'https:'].includes(url.protocol) || url.origin !== origin) {
      throw new Error('CORS_ORIGINS must contain valid HTTP or HTTPS origins');
    }
  }
  const logLevel =
    config.LOG_LEVEL ??
    (nodeEnv === 'test'
      ? 'silent'
      : nodeEnv === 'development'
        ? 'debug'
        : 'info');

  if (
    logLevel !== 'trace' &&
    logLevel !== 'debug' &&
    logLevel !== 'info' &&
    logLevel !== 'warn' &&
    logLevel !== 'error' &&
    logLevel !== 'fatal' &&
    logLevel !== 'silent'
  ) {
    throw new Error('Invalid LOG_LEVEL');
  }
  const secretProvider = config.SECRET_PROVIDER ?? 'local';

  if (
    secretProvider !== 'local' &&
    secretProvider !== 'infisical' &&
    secretProvider !== 'aws'
  ) {
    throw new Error('Invalid SECRET_PROVIDER');
  }

  return {
    NODE_ENV: nodeEnv,
    PORT: port,
    CORS_ORIGINS: corsOrigins,
    SECRET_PROVIDER: secretProvider,
    LOG_LEVEL: logLevel,
  };
}
