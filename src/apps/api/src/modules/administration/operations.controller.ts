import {
  StaffPasskeys,
  passwordStaffEnabled,
} from "../identity/staff-passkeys";
import { RegistrationService } from "../identity/registration.service";
import { sessionHash } from "../identity/login.service";
import {
  Body,
  Controller,
  Get,
  Post,
  Headers,
  Header,
  Query,
  Param,
  ForbiddenException,
  Res,
  Req,
} from "@nestjs/common";
import type { IncomingMessage, ServerResponse } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { OperationsService } from "./operations.service";
import { LoginService } from "../identity/login.service";
function checkOrigin(origin: string) {
  if (origin !== (process.env.APP_ORIGIN ?? "http://127.0.0.1:3000"))
    throw new ForbiddenException();
}
@Controller()
export class OperationsController {
  constructor(
    private readonly operations: OperationsService,
    private readonly loginService: LoginService,
    private readonly devices: StaffPasskeys,
    private readonly registration: RegistrationService,
  ) {}
  @Post("auth/login")
  @Header("Cache-Control", "private, no-store")
  async login(
    @Body() body: unknown,
    @Headers("origin") origin: string,
    @Req() req: IncomingMessage,
    @Res({ passthrough: true }) res: ServerResponse,
  ) {
    checkOrigin(origin);
    const { token, expires, redirect } = await this.loginService.login(
      body,
      req.socket.remoteAddress ?? "local",
    );
    res.setHeader(
      "Set-Cookie",
      "pio_session=" +
        token +
        "; Path=/; HttpOnly; SameSite=Lax; Expires=" +
        expires.toUTCString() +
        (process.env.NODE_ENV === "production" ||
        process.env.PIO_DB_ENV === "production"
          ? "; Secure"
          : ""),
    );
    return {
      redirect:
        redirect === "/admin" && !passwordStaffEnabled()
          ? "/staff-security"
          : redirect,
    };
  }
  @Get("media/:id") async media(
    @Headers("cookie") cookie: string,
    @Req() req: IncomingMessage & { params: { id: string } },
    @Res() res: ServerResponse,
  ) {
    const file = await this.operations.media(cookie, req.params.id);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", file.content_type);
    res.setHeader("Accept-Ranges", "bytes");
    const total = file.bytes.length;
    const range = req.headers.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      let start = 0,
        end = total - 1;
      if (m) {
        start = m[1] ? Number(m[1]) : Math.max(0, total - Number(m[2]));
        end = m[1] && m[2] ? Math.min(end, Number(m[2])) : end;
      }
      if (!m || (!m[1] && !m[2]) || start > end || start >= total) {
        res.statusCode = 416;
        res.setHeader("Content-Range", "bytes */" + total);
        res.end();
        return;
      }
      res.statusCode = 206;
      res.setHeader(
        "Content-Range",
        "bytes " + start + "-" + end + "/" + total,
      );
      res.end(file.bytes.subarray(start, end + 1));
      return;
    }
    res.end(file.bytes);
  }
  @Get("catalog") @Header("Cache-Control", "private, no-store") catalog(
    @Headers("cookie") cookie: string,
    @Query() query: unknown,
  ) {
    return this.operations.catalog(cookie, query);
  }
  @Get("catalog/public")
  @Header("Cache-Control", "no-store")
  publicListings() {
    return this.operations.publicListings();
  }
  @Get("invitations/:id/share")
  @Header("Cache-Control", "private, no-store")
  shareInvitation(@Headers("cookie") cookie: string, @Param("id") id: string) {
    return this.operations.shareInvitation(cookie, id);
  }
  @Get("favorites")
  @Header("Cache-Control", "private, no-store")
  favorites(@Headers("cookie") cookie: string, @Query() query: unknown) {
    return this.operations.favorites(cookie, query);
  }
  @Get("notifications")
  @Header("Cache-Control", "private, no-store")
  notifications(
    @Headers("cookie") cookie: string,
    @Query() query: Record<string, string>,
  ) {
    return this.operations.notifications(cookie, query);
  }
  @Post("notifications/device")
  @Header("Cache-Control", "private, no-store")
  notificationDevice(
    @Headers("cookie") cookie: string,
    @Headers("origin") origin: string,
    @Headers("x-csrf-token") csrf: string,
    @Body() body: unknown,
  ) {
    checkOrigin(origin);
    return this.operations.notificationDevice(cookie, csrf, body);
  }
  @Get("notifications/deliver")
  @Header("Cache-Control", "private, no-store")
  async deliver(@Headers("authorization") authorization?: string) {
    const secret = process.env.CRON_SECRET;
    const expected = Buffer.from("Bearer " + secret);
    const actual = Buffer.from(authorization ?? "");
    if (
      !secret ||
      actual.length !== expected.length ||
      !timingSafeEqual(actual, expected)
    )
      throw new ForbiddenException();
    return { processed: await this.operations.deliverNotifications() };
  }
  @Get("conversations")
  @Header("Cache-Control", "private, no-store")
  conversations(
    @Headers("cookie") cookie: string,
    @Query("community") community?: string,
  ) {
    return this.operations.conversations(cookie, community);
  }
  @Get("workspace")
  @Header("Cache-Control", "private, no-store")
  view(
    @Headers("cookie") cookie: string,
    @Query("mode") mode: string,
    @Query("community") community?: string,
    @Query("case") caseId?: string,
    @Query("draft") draftId?: string,
  ) {
    if (mode === "deals") return this.operations.disputes(cookie, caseId);
    if (mode === "compose-draft")
      return this.operations.composeDraft(cookie, draftId, community);
    return this.operations.view(cookie, mode, community);
  }
  @Post("workspace")
  @Header("Cache-Control", "private, no-store")
  command(
    @Headers("cookie") cookie: string,
    @Headers("origin") origin: string,
    @Headers("x-csrf-token") csrf: string,
    @Headers("idempotency-key") key: string,
    @Body() body: unknown,
  ) {
    checkOrigin(origin);
    return this.operations.execute(cookie, csrf, key, body);
  }
  @Get("staff/device")
  @Header("Cache-Control", "private, no-store")
  device(@Headers("cookie") cookie: string) {
    return this.devices.info(cookie);
  }
  @Post("staff/device/options")
  @Header("Cache-Control", "private, no-store")
  options(
    @Body("setupCode") setupCode: string | undefined,
    @Headers("cookie") cookie: string,
    @Headers("origin") origin: string,
    @Headers("x-csrf-token") csrf: string,
  ) {
    checkOrigin(origin);
    return this.devices.options(cookie, csrf, setupCode);
  }
  @Post("staff/device/verify")
  @Header("Cache-Control", "private, no-store")
  async verify(
    @Headers("cookie") cookie: string,
    @Headers("origin") origin: string,
    @Headers("x-csrf-token") csrf: string,
    @Body() body: unknown,
    @Res({ passthrough: true }) res: ServerResponse,
  ) {
    checkOrigin(origin);
    const outcome = await this.devices.verify(cookie, csrf, body);
    if (outcome.token && outcome.expires)
      res.setHeader(
        "Set-Cookie",
        "pio_session=" +
          outcome.token +
          "; Path=/; HttpOnly; SameSite=Lax; Expires=" +
          outcome.expires.toUTCString() +
          (process.env.NODE_ENV === "production" ||
          process.env.PIO_DB_ENV === "production"
            ? "; Secure"
            : ""),
      );
    return { authenticated: outcome.authenticated };
  }
  @Post("auth/logout")
  async logout(
    @Headers("cookie") cookie: string,
    @Headers("origin") origin: string,
    @Headers("x-csrf-token") csrf: string,
    @Res({ passthrough: true }) res: ServerResponse,
  ) {
    checkOrigin(origin);
    const result = await this.registration.db.query(
      "UPDATE sessions SET revoked_at=now() WHERE token_hash=$1 AND csrf_token=$2 AND revoked_at IS NULL",
      [sessionHash(cookie), csrf],
    );
    if (!result.rowCount) throw new ForbiddenException();
    res.setHeader(
      "Set-Cookie",
      "pio_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0",
    );
    return { signedOut: true };
  }
}
