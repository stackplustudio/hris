import { UnprocessableEntityException } from '@nestjs/common';

const EARTH_RADIUS_METERS = 6_371_000;

export const SUPPORTED_TIMEZONES: Record<string, number> = {
  'Asia/Jakarta': 7,
  'Asia/Makassar': 8,
  'Asia/Jayapura': 9,
  UTC: 0,
};

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function localTimeParts(utcNow: Date, timezone = 'Asia/Jakarta') {
  const offsetHours = SUPPORTED_TIMEZONES[timezone] ?? 7;
  const shifted = new Date(utcNow.getTime() + offsetHours * 3_600_000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
    minutesOfDay: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

export function resolveWorkDate(
  utcNow: Date,
  timezone = 'Asia/Jakarta',
  shift?: { crossesMidnight: boolean; endTime: string } | null,
): Date {
  const local = localTimeParts(utcNow, timezone);
  const date = new Date(Date.UTC(local.year, local.month, local.day));
  if (shift?.crossesMidnight) {
    const endMinutes = parseMinutes(shift.endTime);
    if (local.minutesOfDay <= endMinutes) {
      date.setUTCDate(date.getUTCDate() - 1);
    }
  }
  return date;
}

export function evaluateLateness(
  utcNow: Date,
  timezone = 'Asia/Jakarta',
  shift?: {
    startTime: string;
    lateGracePeriodMinutes: number;
    crossesMidnight: boolean;
    isFlexible: boolean;
  } | null,
): { isLate: boolean; lateMinutes: number; status: 'PRESENT' | 'LATE' } {
  if (shift?.isFlexible) {
    return { isLate: false, lateMinutes: 0, status: 'PRESENT' };
  }
  const local = localTimeParts(utcNow, timezone);
  const startMinutes = shift ? parseMinutes(shift.startTime) : 9 * 60;
  const grace = shift ? shift.lateGracePeriodMinutes : 15;
  let delta = local.minutesOfDay - startMinutes;
  if (shift?.crossesMidnight && local.minutesOfDay < startMinutes - 360) {
    delta += 24 * 60;
  }
  if (delta <= grace) {
    return { isLate: false, lateMinutes: 0, status: 'PRESENT' };
  }
  return { isLate: true, lateMinutes: delta, status: 'LATE' };
}

export const ACCEPTED_LIVENESS_METHODS = [
  'BLINK',
  'SMILE',
  'TURN_LEFT',
  'TURN_RIGHT',
] as const;

export function parseSelfieAndLiveness(input: {
  selfieBase64?: string;
  livenessVerified?: boolean;
  livenessMethod?: string;
}): {
  buffer: Buffer;
  contentType: string;
  extension: string;
  method: string;
} {
  if (
    !input.livenessVerified ||
    !input.livenessMethod ||
    !ACCEPTED_LIVENESS_METHODS.includes(
      input.livenessMethod as (typeof ACCEPTED_LIVENESS_METHODS)[number],
    )
  ) {
    throw new UnprocessableEntityException({
      code: 'LIVENESS_VERIFICATION_FAILED',
      message: 'Verifikasi liveness wajah (BLINK/SMILE/TURN) wajib lulus.',
    });
  }
  if (!input.selfieBase64) {
    throw new UnprocessableEntityException({
      code: 'SELFIE_REQUIRED',
      message: 'Foto selfie wajib dilampirkan untuk absensi.',
    });
  }
  const match = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
    input.selfieBase64.trim(),
  );
  if (!match) {
    throw new UnprocessableEntityException({
      code: 'INVALID_SELFIE_IMAGE',
      message: 'Format foto selfie harus base64 JPEG, PNG, atau WebP.',
    });
  }
  const buffer = Buffer.from(match[3], 'base64');
  if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
    throw new UnprocessableEntityException({
      code: 'INVALID_SELFIE_SIZE',
      message: 'Ukuran foto selfie maksimal 2 MB.',
    });
  }
  return {
    buffer,
    contentType: match[1],
    extension: match[2] === 'jpeg' ? 'jpg' : match[2],
    method: input.livenessMethod,
  };
}
