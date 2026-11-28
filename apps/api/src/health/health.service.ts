import { Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

@Injectable()
export class HealthService {
  constructor(
    @InjectPinoLogger(HealthService.name) private readonly logger: PinoLogger,
  ) {}
  getHealthStatus(): object {
    this.logger.info('Health check service called');
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      server: 'Pass It On API - Server',
    };
  }
}
