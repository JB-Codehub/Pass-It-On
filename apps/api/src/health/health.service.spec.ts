import { Test, TestingModule } from '@nestjs/testing';
import { getLoggerToken } from 'nestjs-pino';

import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { createMockLogger } from '../../test/mocks/logger.mock';

describe('HealthController', () => {
  let controller: HealthController;
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      controllers: [HealthController],

      providers: [
        {
          provide: getLoggerToken(HealthController.name),
          useValue: createMockLogger(),
        },
        {
          provide: HealthService,
          useValue: {
            getHealthStatus: jest.fn().mockReturnValue({
              status: 'ok',
              timestamp: '2026-11-29T00:00:00.000Z',
              server: 'Pass It On API - Server',
            }),
          },
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  afterEach(async () => {
    await module?.close();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
