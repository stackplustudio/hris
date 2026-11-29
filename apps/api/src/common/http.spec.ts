import { match } from '../../test/matchers';
import { ApiExceptionFilter, serialize } from './http';
import { Prisma } from '@cahyodev/database';
import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
describe('API serialization and safe error mapping', () => {
  it('serializes nested bigint and dates without precision loss', () => {
    expect(
      serialize({
        money: 9007199254740993n,
        created: new Date('2026-11-28T00:00:00Z'),
        list: [1n, null, 'text'],
      }),
    ).toEqual({
      money: '9007199254740993',
      created: '2026-11-28T00:00:00.000Z',
      list: ['1', null, 'text'],
    });
  });
  it.each([
    ['P2002', 409, 'DUPLICATE_DATA'],
    ['P2025', 404, 'NOT_FOUND'],
    ['P2003', 422, 'INVALID_RELATION'],
    ['P2034', 409, 'DATA_CONFLICT'],
  ])('maps %s to safe status', (code, status, expectedCode) => {
    const json = jest.fn(),
      setStatus = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ requestId: 'request-uji' }),
        getResponse: () => ({ status: setStatus }),
      }),
    } as unknown as ArgumentsHost;
    new ApiExceptionFilter().catch(
      new Prisma.PrismaClientKnownRequestError('internal connection', {
        code,
        clientVersion: '5.22.0',
      }),
      host,
    );
    expect(setStatus).toHaveBeenCalledWith(status);
    expect(json).toHaveBeenCalledWith(
      match.object({ code: expectedCode, requestId: 'request-uji' }),
    );
    expect(JSON.stringify(json.mock.calls)).not.toContain(
      'internal connection',
    );
  });
  it.each([
    new Error('secret details'),
    new ServiceUnavailableException('database secret'),
    new BadRequestException({
      code: 'VALIDATION_ERROR',
      message: 'Periksa input.',
      details: [{ field: 'email' }],
    }),
  ])('returns controlled error information', (error) => {
    const json = jest.fn(),
      setStatus = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({}),
        getResponse: () => ({ status: setStatus }),
      }),
    } as unknown as ArgumentsHost;
    new ApiExceptionFilter().catch(error, host);
    expect(JSON.stringify(json.mock.calls)).not.toContain('secret');
    expect(json).toHaveBeenCalledWith(
      match.object({ requestId: match.any(String) }),
    );
  });
});
