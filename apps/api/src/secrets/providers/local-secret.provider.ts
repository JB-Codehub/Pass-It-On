import { Injectable } from '@nestjs/common';
import type { SecretProvider } from '../interface/secret-provider.interface';

@Injectable()
export class LocalSecretProvider implements SecretProvider {
  getSecret(key: string): Promise<string | undefined> {
    return Promise.resolve(process.env[key]);
  }
}
