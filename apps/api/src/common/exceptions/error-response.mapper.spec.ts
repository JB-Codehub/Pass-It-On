import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';

import { mapException } from './error-response.mapper';

describe('mapException', () => {
  it('should map a not found exception', () => {
    const result = mapException(new NotFoundException('Community not found'));

    expect(result).toEqual({
      statusCode: 404,
      errorCode: 'NOT_FOUND',
      message: 'Community not found',
    });
  });

  it('should map a forbidden exception', () => {
    const result = mapException(new ForbiddenException('Access denied'));

    expect(result.statusCode).toBe(403);
    expect(result.errorCode).toBe('FORBIDDEN');
  });

  it('should support multiple validation errors', () => {
    const result = mapException(
      new BadRequestException(['Title is required', 'Description is required']),
    );

    expect(result.message).toEqual([
      'Title is required',
      'Description is required',
    ]);
  });

  it('should hide unexpected internal errors', () => {
    const result = mapException(new Error('Confidential database information'));

    expect(result).toEqual({
      statusCode: 500,
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected server error occurred',
    });
  });

  it('should hide explicit server exception details', () => {
    const result = mapException(
      new InternalServerErrorException('Internal infrastructure information'),
    );

    expect(result.message).toBe('An unexpected server error occurred');
  });

  it('should handle unknown thrown values', () => {
    const result = mapException('Unexpected failure');

    expect(result.statusCode).toBe(500);
    expect(result.errorCode).toBe('INTERNAL_SERVER_ERROR');
  });
});
