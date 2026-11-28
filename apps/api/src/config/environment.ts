export type environment = 'development' | 'production' | 'test';

export interface EnvironmentVariables {
  NODE_ENV: environment;
  PORT: number;
  CORS_ORIGINS: string[];
  LOG_LEVEL: LogLevel;
  SECRET_PROVIDER: SecretProviderType;
}

export type LogLevel =
  'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal' | 'silent';

export type SecretProviderType = 'local' | 'infisical' | 'aws';
