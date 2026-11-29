import { Catch, HttpException, Injectable, Logger } from '@nestjs/common';
import type {
  ArgumentsHost,
  CallHandler,
  ExceptionFilter,
  ExecutionContext,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Prisma } from '@cahyodev/database';
import type { Request, Response } from 'express';
import { map } from 'rxjs/operators';
import { randomUUID } from 'node:crypto';

type HttpRequest = Request & { requestId?: string };
export function serialize(value: unknown): unknown {
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(serialize);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, serialize(item)]),
    );
  return value;
}

@Injectable()
export class ApiResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}
  intercept(context: ExecutionContext, next: CallHandler) {
    const response = context.switchToHttp().getResponse<Response>();
    return next.handle().pipe(
      map((value: unknown) => {
        if (this.reflector.get<boolean>('raw-response', context.getHandler()))
          return serialize(value);
        if (value && typeof value === 'object' && 'data' in value) {
          if ('meta' in value)
            response.setHeader('X-Pagination', JSON.stringify(value.meta));
          return serialize(value);
        }
        return { data: serialize(value) };
      }),
    );
  }
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);
  catch(error: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<HttpRequest>();
    const response = http.getResponse<Response>();
    let status = 500;
    let code = 'INTERNAL_ERROR';
    let message = 'Terjadi kesalahan. Silakan coba lagi.';
    let details: unknown;
    if (error instanceof HttpException) {
      status = error.getStatus();
      const body = error.getResponse();
      const content =
        typeof body === 'string'
          ? { message: body }
          : (body as Record<string, unknown>);
      code = typeof content.code === 'string' ? content.code : 'HTTP_' + status;
      if (status < 500 && typeof content.message === 'string')
        message = content.message;
      details = content.details;
    } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        status = 409;
        code = 'DUPLICATE_DATA';
        message = 'Data tersebut sudah terdaftar.';
      }
      if (error.code === 'P2025') {
        status = 404;
        code = 'NOT_FOUND';
        message = 'Data tidak ditemukan.';
      }
      if (error.code === 'P2003') {
        status = 422;
        code = 'INVALID_RELATION';
        message = 'Data terkait tidak valid atau masih digunakan.';
      }
      if (error.code === 'P2034') {
        status = 409;
        code = 'DATA_CONFLICT';
        message = 'Data berubah selama diproses. Muat ulang dan coba lagi.';
      }
    }
    const requestId = request.requestId ?? randomUUID();
    if (status >= 500)
      this.logger.error({ requestId, statusCode: status, code });
    response.status(status).json({
      statusCode: status,
      code,
      message,
      ...(details ? { details } : {}),
      requestId,
    });
  }
}
