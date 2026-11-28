import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import type { EnvironmentVariables } from '../config/environment';
import { createLoggingConfig } from './logging.config';

@Module({
  imports: [
    LoggerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],

      useFactory: (
        configService: ConfigService<EnvironmentVariables, true>,
      ) => {
        const nodeEnv = configService.getOrThrow('NODE_ENV', { infer: true });

        const logLevel = configService.getOrThrow('LOG_LEVEL', { infer: true });

        return createLoggingConfig(nodeEnv, logLevel);
      },
    }),
  ],
  exports: [LoggerModule],
})
export class LoggingModule {}
