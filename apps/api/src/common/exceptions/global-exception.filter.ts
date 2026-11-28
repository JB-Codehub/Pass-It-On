import { Catch, Injectable } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Request, Response } from 'express';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

import { mapException } from './error-response.mapper';
import type { ErrorResponse } from './interfaces/error-response.interface';

@Catch()
@Injectable()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(GlobalExceptionFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();

    const request = context.getRequest<Request>();
    const response = context.getResponse<Response>();

    const mappedError = mapException(exception);

    const requestHeader = response.getHeader('X-Request-ID');

    const requestId = typeof requestHeader === 'string' ? requestHeader : null;

    const errorResponse: ErrorResponse = {
      success: false,
      ...mappedError,
      requestId,
      timestamp: new Date().toISOString(),
      path: request.path,
    };

    const logMetadata = {
      operation: 'http.exception',
      requestId,
      statusCode: mappedError.statusCode,
      errorCode: mappedError.errorCode,
      method: request.method,
      path: request.path,
      exceptionType:
        exception instanceof Error ? exception.name : 'UnknownException',
    };

    if (mappedError.statusCode >= 500) {
      this.logger.error(logMetadata, 'HTTP request failed');
    } else {
      this.logger.warn(logMetadata, 'HTTP request rejected');
    }

    if (response.headersSent) {
      response.end();
      return;
    }

    response.status(mappedError.statusCode).json(errorResponse);
  }
}
