export type environment = 'development' | 'production' | 'test';

export interface EnvironmentVariables {
  NODE_ENV: environment;
  PORT: number;
  CORS_ORIGINS: string[];
}
