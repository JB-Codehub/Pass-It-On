import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthService {
  getHealthStatus(): object {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      server: 'Pass It On API - Server',
    };
  }
}
