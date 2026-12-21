import { UnprocessableEntityException } from '@nestjs/common';
import {
  evaluateLateness,
  haversineMeters,
  parseSelfieAndLiveness,
  resolveWorkDate,
} from './geofence';

describe('Geofence, Timezone, Shift, and Liveness', () => {
  it('computes Haversine distance accurately for 25m and 120m', () => {
    const officeLat = -6.2;
    const officeLng = 106.816666;
    // ~25m north
    const near = haversineMeters(
      officeLat + 0.000225,
      officeLng,
      officeLat,
      officeLng,
    );
    expect(near).toBeGreaterThanOrEqual(20);
    expect(near).toBeLessThanOrEqual(30);

    // ~120m north
    const far = haversineMeters(
      officeLat + 0.00108,
      officeLng,
      officeLat,
      officeLng,
    );
    expect(far).toBeGreaterThanOrEqual(115);
    expect(far).toBeLessThanOrEqual(125);
  });

  it('resolves WIB, WITA, WIT, and overnight shift work dates without UTC off-by-one', () => {
    // 2026-12-14T18:00:00Z = 2026-12-15 01:00 WIB
    const wibOneAm = new Date('2026-12-14T18:00:00.000Z');
    expect(
      resolveWorkDate(wibOneAm, 'Asia/Jakarta').toISOString().slice(0, 10),
    ).toBe('2026-12-15');
    expect(
      resolveWorkDate(wibOneAm, 'Asia/Makassar').toISOString().slice(0, 10),
    ).toBe('2026-12-15');
    expect(
      resolveWorkDate(wibOneAm, 'Asia/Jayapura').toISOString().slice(0, 10),
    ).toBe('2026-12-15');

    // Night shift 22:00-06:00 at 01:00 WIB belongs to Dec 14 work date
    expect(
      resolveWorkDate(wibOneAm, 'Asia/Jakarta', {
        crossesMidnight: true,
        endTime: '06:00',
      })
        .toISOString()
        .slice(0, 10),
    ).toBe('2026-12-14');
  });

  it('evaluates lateness against shift start and grace period', () => {
    // 09:10 WIB (02:10 UTC) with 09:00 start & 15m grace -> PRESENT
    expect(
      evaluateLateness(new Date('2026-12-15T02:10:00.000Z'), 'Asia/Jakarta', {
        startTime: '09:00',
        lateGracePeriodMinutes: 15,
        crossesMidnight: false,
        isFlexible: false,
      }),
    ).toEqual({ isLate: false, lateMinutes: 0, status: 'PRESENT' });

    // 09:20 WIB (02:20 UTC) -> LATE 20 minutes
    expect(
      evaluateLateness(new Date('2026-12-15T02:20:00.000Z'), 'Asia/Jakarta', {
        startTime: '09:00',
        lateGracePeriodMinutes: 15,
        crossesMidnight: false,
        isFlexible: false,
      }),
    ).toEqual({ isLate: true, lateMinutes: 20, status: 'LATE' });
  });

  it('validates selfie image and liveness proof before storage upload', () => {
    const validPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const parsed = parseSelfieAndLiveness({
      selfieBase64: validPng,
      livenessVerified: true,
      livenessMethod: 'BLINK',
    });
    expect(parsed.contentType).toBe('image/png');
    expect(parsed.method).toBe('BLINK');

    expect(() =>
      parseSelfieAndLiveness({
        selfieBase64: validPng,
        livenessVerified: false,
        livenessMethod: 'BLINK',
      }),
    ).toThrow(UnprocessableEntityException);
  });
});
