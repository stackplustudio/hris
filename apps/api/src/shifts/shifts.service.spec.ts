import { ConflictException, ForbiddenException } from '@nestjs/common';
import { ShiftsService } from './shifts.service';
import { AccessService } from '../common/access.service';
import {
  actor,
  database,
  EMPLOYEE,
  OTHER_EMPLOYEE,
  prismaMock,
  TENANT,
} from '../../test/helpers';

describe('ShiftsService swaps and conflict detection', () => {
  it('rejects conflicting shift swaps on the same date', async () => {
    const db = database();
    const prisma = prismaMock(db);
    const service = new ShiftsService(prisma, new AccessService(prisma));

    db.employee.findFirst.mockResolvedValue({ id: OTHER_EMPLOYEE });
    db.shift.findFirst.mockResolvedValue({ id: 'shift-1' });
    db.shiftSwapRequest.findFirst.mockResolvedValue({ id: 'existing-swap' });

    await expect(
      service.createSwap(actor('EMPLOYEE'), {
        targetEmployeeId: OTHER_EMPLOYEE,
        requesterShiftId: 'shift-1',
        targetShiftId: 'shift-2',
        swapDate: '2026-12-22',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('forbids self-approval of shift swaps', async () => {
    const db = database();
    const prisma = prismaMock(db);
    const service = new ShiftsService(prisma, new AccessService(prisma));

    db.shiftSwapRequest.findFirst.mockResolvedValue({
      id: 'swap-1',
      tenantId: TENANT,
      requesterId: EMPLOYEE,
      targetEmployeeId: OTHER_EMPLOYEE,
      status: 'PENDING_MANAGER',
    });

    await expect(
      service.approveSwap(actor('MANAGER'), 'swap-1', { approve: true }),
    ).rejects.toThrow(ForbiddenException);
  });
});
