import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common/services/logger.service';
import { ConfigService } from '@nestjs/config';
import { EnvironmentVariables } from './config/environment';
import { SecretService } from './secrets/secret.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const secretService = app.get(SecretService);

  const configService =
    app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);

  const port = await secretService.getOrThrow('PORT');

  const corsOrigins = configService.getOrThrow('CORS_ORIGINS', { infer: true });

  app.enableCors({
    origin: corsOrigins,
  });

  await app.listen(port, '0.0.0.0');
}
void bootstrap().catch((err) => {
  Logger.error(err, undefined, 'Bootstrap');
  process.exit(1);
});
