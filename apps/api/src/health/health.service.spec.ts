import { Test, TestingModule } from '@nestjs/testing';
import { HealthService } from './health.service';

describe('HealthService', () => {
  let service: HealthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [HealthService],
    }).compile();

    service = module.get<HealthService>(HealthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return health status', () => {
    const healthStatus = service.getHealthStatus();
    expect(healthStatus).toHaveProperty('status', 'ok');
    expect(healthStatus).toHaveProperty('timestamp');
    expect(healthStatus).toHaveProperty('server', 'Pass It On API - Server');
  });
});
