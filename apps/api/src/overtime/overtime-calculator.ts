import { OvertimeDayType } from '@cahyodev/database';

export function calculateOvertimePayRupiah(input: {
  baseSalaryRupiah: number | bigint;
  hours: number;
  dayType: OvertimeDayType;
}): number {
  const baseSalary = Number(input.baseSalaryRupiah);
  if (!Number.isFinite(baseSalary) || baseSalary <= 0 || input.hours <= 0) {
    return 0;
  }

  let multiplierSum = 0;
  let remaining = input.hours;

  if (input.dayType === 'WORKDAY') {
    const firstHour = Math.min(remaining, 1);
    multiplierSum += firstHour * 1.5;
    remaining -= firstHour;
    if (remaining > 0) {
      multiplierSum += remaining * 2;
    }
  } else {
    const tier1 = Math.min(remaining, 7);
    multiplierSum += tier1 * 2;
    remaining -= tier1;
    if (remaining > 0) {
      const tier2 = Math.min(remaining, 1);
      multiplierSum += tier2 * 3;
      remaining -= tier2;
    }
    if (remaining > 0) {
      multiplierSum += remaining * 4;
    }
  }

  return Math.round((multiplierSum * baseSalary) / 173);
}
