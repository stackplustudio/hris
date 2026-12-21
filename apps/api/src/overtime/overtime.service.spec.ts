import { ForbiddenException } from '@nestjs/common';
import { match } from '../../test/matchers';
import { calculateOvertimePayRupiah } from './overtime-calculator';
import { OvertimeService } from './overtime.service';
import { AccessService } from '../common/access.service';
import {
  actor,
  database,
  EMPLOYEE,
  OTHER_EMPLOYEE,
  prismaMock,
  TENANT,
} from '../../test/helpers';

describe('Overtime PP 35/2021 & OvertimeService', () => {
  it('calculates 3h workday overtime at Rp 8,650,000 as Rp 275,000', () => {
    expect(
      calculateOvertimePayRupiah({
        baseSalaryRupiah: 8_650_000,
        hours: 3,
        dayType: 'WORKDAY',
      }),
    ).toBe(275_000);
  });

  it('calculates weekend/holiday overtime across 2x, 3x, and 4x tiers', () => {
    // 10h @ 8,650,000 (50,000/h): (7*2 + 1*3 + 2*4) = 25 * 50,000 = 1,250,000
    expect(
      calculateOvertimePayRupiah({
        baseSalaryRupiah: 8_650_000,
        hours: 10,
        dayType: 'WEEKEND_HOLIDAY',
      }),
    ).toBe(1_250_000);
  });

  it('forbids self-approval and stores Rp 0 on rejection', async () => {
    const db = database();
    const prisma = prismaMock(db);
    const service = new OvertimeService(prisma, new AccessService(prisma));

    db.overtimeRequest.findFirst.mockResolvedValue({
      id: 'ot-1',
      tenantId: TENANT,
      employeeId: EMPLOYEE,
      hours: 3,
      dayType: 'WORKDAY',
      status: 'PENDING',
      employee: { id: EMPLOYEE, baseSalaryRupiah: 8_650_000n },
    });

    await expect(
      service.decide(actor('MANAGER'), 'ot-1', { approve: true }),
    ).rejects.toThrow(ForbiddenException);

    db.overtimeRequest.findFirst.mockResolvedValue({
      id: 'ot-2',
      tenantId: TENANT,
      employeeId: OTHER_EMPLOYEE,
      hours: 3,
      dayType: 'WORKDAY',
      status: 'PENDING',
      employee: { id: OTHER_EMPLOYEE, baseSalaryRupiah: 8_650_000n },
    });

    await service.decide(actor('HR_ADMIN'), 'ot-2', { approve: false });
    expect(db.overtimeRequest.update).toHaveBeenCalledWith(
      match.object({
        data: match.object({
          status: 'REJECTED',
          calculatedPayRupiah: 0n,
        }),
      }),
    );
  });
});
