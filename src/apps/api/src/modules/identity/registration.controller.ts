import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  Headers,
  Module,
  Post,
  Res,
} from "@nestjs/common";
import { OperationsController } from "../administration/operations.controller";
import { OperationsService } from "../administration/operations.service";
import { LoginService } from "./login.service";
import { StaffPasskeys } from "./staff-passkeys";
import { ProfileController, ProfileService } from "./profile.controller";
import type { ServerResponse } from "node:http";
import { RegistrationService } from "./registration.service";
@Controller("auth")
class RegistrationController {
  constructor(private readonly service: RegistrationService) {}
  @Post("invitation")
  @Header("Cache-Control", "private, no-store")
  inspect(@Body("token") token: unknown) {
    return this.service.inspect(token);
  }
  @Post("register")
  @Header("Cache-Control", "private, no-store")
  async register(
    @Body() body: unknown,
    @Headers("origin") origin: string,
    @Headers("idempotency-key") key: string,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    if (origin !== (process.env.APP_ORIGIN ?? "http://127.0.0.1:3000"))
      throw new ForbiddenException();
    const result = await this.service.register(body, key);
    response.setHeader(
      "Set-Cookie",
      "pio_session=" +
        result.sessionToken +
        "; HttpOnly; SameSite=Lax; Path=/; Expires=" +
        result.expires.toUTCString() +
        (process.env.NODE_ENV === "production" ? "; Secure" : ""),
    );
    return { status: "REGISTERED", ...(result.staff ? { staff: true } : {}) };
  }
  @Get("me")
  @Header("Cache-Control", "private, no-store")
  me(@Headers("cookie") cookie: string) {
    return this.service.membership(cookie);
  }
  @Get("marketplace-access")
  @Header("Cache-Control", "private, no-store")
  access(@Headers("cookie") cookie: string) {
    return this.service.marketplaceAccess(cookie);
  }
}
@Module({
  controllers: [
    RegistrationController,
    OperationsController,
    ProfileController,
  ],
  providers: [
    RegistrationService,
    OperationsService,
    LoginService,
    StaffPasskeys,
    ProfileService,
  ],
})
export class RegistrationModule {}
