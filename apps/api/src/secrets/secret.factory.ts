import type { SecretProviderType } from '../config/environment';
import type { SecretProvider } from './interface/secret-provider.interface';

export function createSecretProvider(
  providerType: SecretProviderType,
  localProvider: SecretProvider,
): SecretProvider {
  switch (providerType) {
    case 'local':
      return localProvider;

    case 'infisical':
      throw new Error('Infisical secret provider is not implemented');

    case 'aws':
      throw new Error('AWS secret provider is not implemented');

    default:
      throw new Error('Unsupported secret provider');
  }
}
