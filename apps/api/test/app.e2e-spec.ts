import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((res) => {
        expect(res.body).toHaveProperty('status', 'ok');
        expect(res.body).toHaveProperty('timestamp');
        expect(res.body).toHaveProperty('server', 'Pass It On API - Server');
      });
  });

  it('should return a standardized 404 response', async () => {
    const response = await request(app.getHttpServer())
      .get('/non-existing-route')
      .expect(404);

    expect(response.body).toMatchObject({
      success: false,
      statusCode: 404,
      errorCode: 'NOT_FOUND',
      path: '/non-existing-route',
    });

    expect(response.headers['x-request-id']).toEqual(expect.any(String));

    expect(response.body).toMatchObject({
      requestId: response.headers['x-request-id'],
    });
  });

  afterEach(async () => {
    await app.close();
  });
});
