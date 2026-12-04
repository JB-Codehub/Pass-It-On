import "reflect-metadata";
import { RegistrationModule } from "./modules/identity/registration.controller";
import { Controller, Get, Module } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { NestFactory } from "@nestjs/core";

@Controller("health")
class HealthController {
  @Get()
  status() {
    return { status: "ok" };
  }
}

@Module({ imports: [RegistrationModule], controllers: [HealthController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser("json", { limit: "17mb" });
  app.setGlobalPrefix("api/v1");
  await app.listen(
    Number(process.env.PORT ?? process.env.API_PORT ?? 3002),
    process.env.VERCEL ? "0.0.0.0" : "127.0.0.1",
  );
}
void bootstrap();
