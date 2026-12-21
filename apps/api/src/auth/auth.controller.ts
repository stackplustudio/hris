import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response, CookieOptions } from 'express';
import { AuthService } from './auth.service';
import {
  ActivateEmailDto,
  ChangePasswordDto,
  IssueResetDto,
  LoginDto,
  RegisterTenantDto,
  ResetPasswordDto,
} from './dto/auth.dto';
import { CurrentUser, Public, Roles } from './decorators';
import type { AuthUser } from './auth-user';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  private options(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.getOrThrow<string>('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: '/',
    };
  }
  private setCookies(
    response: Response,
    result: { accessToken: string; refreshToken: string },
  ) {
    response.cookie('token', result.accessToken, {
      ...this.options(),
      maxAge: this.config.getOrThrow<number>('ACCESS_TOKEN_SECONDS') * 1000,
    });
    response.cookie('refresh_token', result.refreshToken, {
      ...this.options(),
      maxAge: this.config.getOrThrow<number>('REFRESH_TOKEN_SECONDS') * 1000,
    });
    response.setHeader('Cache-Control', 'no-store');
  }
  private refreshCookie(request: Request): string | undefined {
    const cookies = request.cookies as Record<string, unknown> | undefined;
    return typeof cookies?.refresh_token === 'string'
      ? cookies.refresh_token
      : undefined;
  }
  private clearCookies(response: Response) {
    response.clearCookie('token', this.options());
    response.clearCookie('refresh_token', this.options());
    response.setHeader('Cache-Control', 'no-store');
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.login(body);
    this.setCookies(response, result);
    return { message: 'Login berhasil.', user: result.user };
  }

  @Public()
  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  register(@Body() body: RegisterTenantDto) {
    return this.auth.registerTenant(body);
  }

  @Public()
  @Post('activate')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  activate(@Body() body: ActivateEmailDto) {
    return this.auth.activateEmail(body);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    try {
      const result = await this.auth.refresh(this.refreshCookie(request));
      this.setCookies(response, result);
      return { user: result.user };
    } catch (error) {
      this.clearCookies(response);
      throw error;
    }
  }

  @Get('profile')
  profile(
    @CurrentUser() actor: AuthUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    response.setHeader('Cache-Control', 'no-store');
    return this.auth.profile(actor);
  }

  @Public()
  @Post('logout')
  @HttpCode(200)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const cookies = request.cookies as Record<string, unknown> | undefined;
    const accessToken = request.headers.authorization?.startsWith('Bearer ')
      ? request.headers.authorization.slice(7)
      : typeof cookies?.token === 'string'
        ? cookies.token
        : undefined;
    await this.auth.logout(this.refreshCookie(request), accessToken);
    this.clearCookies(response);
    return { message: 'Anda berhasil keluar.' };
  }

  @Roles('COMPANY_ADMIN')
  @Post('password-reset-tokens')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  issueReset(
    @CurrentUser() actor: AuthUser,
    @Body() body: IssueResetDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    response.setHeader('Cache-Control', 'no-store');
    return this.auth.issueReset(actor, body);
  }

  @Public()
  @Patch('reset-password')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async reset(
    @Body() body: ResetPasswordDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.resetPassword(body);
    this.clearCookies(response);
    return result;
  }

  @Patch('password')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async changePassword(
    @CurrentUser() actor: AuthUser,
    @Body() body: ChangePasswordDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.changePassword(actor, body);
    this.clearCookies(response);
    return result;
  }
}
