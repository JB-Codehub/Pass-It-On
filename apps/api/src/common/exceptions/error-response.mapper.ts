import { HttpException, HttpStatus } from '@nestjs/common';
import type { ErrorResponse } from './interfaces/error-response.interface';

type MappedError = Pick<ErrorResponse, 'statusCode' | 'errorCode' | 'message'>;

export function mapException(exception: unknown): MappedError {
  if (exception instanceof HttpException) {
    const statusCode = exception.getStatus();
    const response = exception.getResponse();

    return {
      statusCode,

      errorCode: HttpStatus[statusCode] ?? 'HTTP_ERROR',

      message:
        statusCode >= 500
          ? 'An unexpected server error occurred'
          : extractMessage(response),
    };
  }

  return {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected server error occurred',
  };
}

function extractMessage(response: string | object): string | string[] {
  if (typeof response === 'string') {
    return response;
  }

  if ('message' in response) {
    const message: unknown = response.message;

    if (typeof message === 'string') {
      return message;
    }

    if (
      Array.isArray(message) &&
      message.every((item: unknown): item is string => typeof item === 'string')
    ) {
      return message;
    }
  }

  return 'Request failed';
}
