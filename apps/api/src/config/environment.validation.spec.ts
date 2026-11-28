import { validateEnvironment } from './environment.validation';

describe('validateEnvironment', () => {
  it('should apply development defaults', () => {
    expect(validateEnvironment({})).toEqual({
      NODE_ENV: 'development',
      PORT: 3001,
      CORS_ORIGINS: ['http://localhost:3000'],
      SECRET_PROVIDER: 'local',
      LOG_LEVEL: 'debug',
    });
  });

  it('should convert the port to a number', () => {
    const result = validateEnvironment({
      PORT: '4000',
    });

    expect(result.PORT).toBe(4000);
  });

  it('should normalize comma-separated origins', () => {
    const result = validateEnvironment({
      CORS_ORIGINS: 'http://localhost:3000, https://example.com ',
    });

    expect(result.CORS_ORIGINS).toEqual([
      'http://localhost:3000',
      'https://example.com',
    ]);
  });

  it('should remove duplicate origins', () => {
    const result = validateEnvironment({
      CORS_ORIGINS: 'http://localhost:3000,http://localhost:3000',
    });

    expect(result.CORS_ORIGINS).toEqual(['http://localhost:3000']);
  });

  it('should reject an invalid environment', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'invalid',
      }),
    ).toThrow('Invalid NODE_ENV');
  });

  it.each(['abc', '0', '-1', '65536', '3000.5', ''])(
    'should reject invalid port %s',
    (port) => {
      expect(() =>
        validateEnvironment({
          PORT: port,
        }),
      ).toThrow();
    },
  );

  it.each([
    '*',
    'invalid-url',
    'https://example.com/path',
    'ftp://example.com',
    'https://example.com/',
    '',
  ])('should reject invalid origin %s', (origin) => {
    expect(() =>
      validateEnvironment({
        CORS_ORIGINS: origin,
      }),
    ).toThrow();
  });

  it('should require CORS origins in production', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'production',
      }),
    ).toThrow();
  });

  it('should accept valid production configuration', () => {
    expect(
      validateEnvironment({
        NODE_ENV: 'production',
        PORT: '10000',
        CORS_ORIGINS: 'https://example.com',
      }),
    ).toEqual({
      NODE_ENV: 'production',
      PORT: 10000,
      CORS_ORIGINS: ['https://example.com'],
      SECRET_PROVIDER: 'local',
      LOG_LEVEL: 'info',
    });
  });
});
