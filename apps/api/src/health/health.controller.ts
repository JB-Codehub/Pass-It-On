import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

@Controller('health')
export class HealthController {
  constructor(
    @InjectPinoLogger(HealthController.name)
    private readonly logger: PinoLogger,
    private readonly healthService: HealthService,
  ) {}

  @Get()
  checkHealth(): object {
    this.logger.info('Health check requested');
    return this.healthService.getHealthStatus();
  }
}
