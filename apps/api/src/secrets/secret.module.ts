import { Module } from '@nestjs/common';
import { LocalSecretProvider } from './providers/local-secret.provider';
import { SECRET_PROVIDER } from './secret.constants';
import { SecretService } from './secret.service';

@Module({
  providers: [
    {
      provide: SECRET_PROVIDER,
      useClass: LocalSecretProvider,
    },
    SecretService,
  ],
  exports: [SecretService],
})
export class SecretModule {}
