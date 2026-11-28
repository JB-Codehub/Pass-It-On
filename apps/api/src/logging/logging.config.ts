import { randomUUID } from 'node:crypto';
import type { Params } from 'nestjs-pino';
import type { LogLevel, environment } from '../config/environment';

interface SerializedRequest {
  id?: string | number;
  method?: string;
  url?: string;
}

interface SerializedResponse {
  statusCode?: number;
}

export function createLoggingConfig(
  nodeEnv: environment,
  logLevel: LogLevel,
): Params {
  return {
    pinoHttp: {
      level: logLevel,

      base: {
        service: 'pass-it-on-api',
        environment: nodeEnv,
      },

      // Generate a unique ID for each request.
      genReqId: (_req, res) => {
        const requestId = randomUUID();

        res.setHeader('X-Request-ID', requestId);

        return requestId;
      },

      // Attach the request ID to structured logs.
      customProps: (req) => ({
        requestId: req.id,
      }),

      // Automatically log incoming requests.
      customReceivedMessage: () => 'HTTP request received',

      // Customize the completion message.
      customSuccessMessage: () => 'HTTP request completed',

      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) {
          return 'error';
        }

        if (res.statusCode >= 400) {
          return 'warn';
        }

        return 'info';
      },

      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'res.headers["set-cookie"]',
          'password',
          'accessToken',
          'refreshToken',
          'otp',
          'databaseUrl',
          '*.password',
          '*.accessToken',
          '*.refreshToken',
          '*.otp',
        ],
        censor: '[REDACTED]',
      },

      serializers: {
        req: (req: SerializedRequest) => ({
          id: req.id,
          method: req.method,
          url: req.url?.split('?')[0],
        }),

        res: (res: SerializedResponse) => ({
          statusCode: res.statusCode,
        }),
      },

      ...(nodeEnv === 'development'
        ? {
            transport: {
              target: 'pino-pretty',
              options: {
                colorize: true,
                translateTime: 'SYS:standard',
                singleLine: true,
              },
            },
          }
        : {}),
    },
  };
}
