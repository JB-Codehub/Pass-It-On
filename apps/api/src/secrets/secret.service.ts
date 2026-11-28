import { Inject, Injectable } from '@nestjs/common';
import { SECRET_PROVIDER } from './secret.constants';
import type { SecretProvider } from './interface/secret-provider.interface';

@Injectable()
export class SecretService {
  constructor(
    @Inject(SECRET_PROVIDER)
    private readonly provider: SecretProvider,
  ) {}

  get(key: string): Promise<string | undefined> {
    return this.provider.getSecret(key);
  }

  async getOrThrow(key: string): Promise<string> {
    const value = await this.provider.getSecret(key);

    if (value === undefined || value.trim() === '') {
      throw new Error(`Required secret is missing: ${key}`);
    }

    return value;
  }
}
