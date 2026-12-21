import { ConfigService } from '@nestjs/config';
import { EncryptionService } from './encryption.service';

describe('EncryptionService', () => {
  const keyV1 = 'a'.repeat(64);
  const keyV0 = 'b'.repeat(64);

  it('encrypts and decrypts sensitive values with versioned AES-256-GCM', () => {
    const service = new EncryptionService(
      new ConfigService({ PAYROLL_ENCRYPTION_KEY: keyV1 }),
    );
    expect(service.isConfigured()).toBe(true);
    const cipher = service.encrypt('3201012345670001');
    expect(cipher.startsWith('v1:')).toBe(true);
    expect(cipher).not.toContain('3201012345670001');
    expect(service.decrypt(cipher)).toBe('3201012345670001');
    expect(service.mask('3201012345670001')).toBe('************0001');
  });

  it('decrypts legacy-key data during key rotation', () => {
    const oldService = new EncryptionService(
      new ConfigService({ PAYROLL_ENCRYPTION_KEY: keyV0 }),
    );
    const legacyCipher = oldService
      .encrypt('1234567890')
      .replace(/^v1:/, 'v0:');

    const rotatedService = new EncryptionService(
      new ConfigService({
        PAYROLL_ENCRYPTION_KEY: keyV1,
        PAYROLL_ENCRYPTION_LEGACY_KEYS: `v0:${keyV0}`,
      }),
    );
    expect(rotatedService.decrypt(legacyCipher)).toBe('1234567890');
  });
});
