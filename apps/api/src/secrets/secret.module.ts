import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import type { EnvironmentVariables } from '../config/environment';
import type { SecretProvider } from './interface/secret-provider.interface';
import { LocalSecretProvider } from './providers/local-secret.provider';
import { SECRET_PROVIDER } from './secret.constants';
import { createSecretProvider } from './secret.factory';
import { SecretService } from './secret.service';

@Module({
  imports: [ConfigModule],
  providers: [
    LocalSecretProvider,
    {
      provide: SECRET_PROVIDER,
      inject: [ConfigService, LocalSecretProvider],
      useFactory: (
        configService: ConfigService<EnvironmentVariables, true>,
        localProvider: LocalSecretProvider,
      ): SecretProvider => {
        const providerType = configService.getOrThrow('SECRET_PROVIDER', {
          infer: true,
        });

        return createSecretProvider(providerType, localProvider);
      },
    },
    SecretService,
  ],
  exports: [SecretService],
})
export class SecretModule {}
