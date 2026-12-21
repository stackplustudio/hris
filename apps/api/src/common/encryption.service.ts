import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const KEY_VERSION = 'v1';

@Injectable()
export class EncryptionService {
  private readonly keys = new Map<string, Buffer>();

  constructor(config: ConfigService) {
    const primary = config.get<string>('PAYROLL_ENCRYPTION_KEY')?.trim();
    if (primary && /^[0-9a-fA-F]{64}$/.test(primary)) {
      this.keys.set(KEY_VERSION, Buffer.from(primary, 'hex'));
    }
    const legacy = config.get<string>('PAYROLL_ENCRYPTION_LEGACY_KEYS')?.trim();
    if (legacy) {
      for (const entry of legacy
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)) {
        const [version, hex] = entry.includes(':')
          ? entry.split(':', 2)
          : ['v0', entry];
        if (version && /^[0-9a-fA-F]{64}$/.test(hex)) {
          this.keys.set(version, Buffer.from(hex, 'hex'));
        }
      }
    }
  }

  isConfigured(): boolean {
    return this.keys.has(KEY_VERSION);
  }

  encrypt(plaintext: string): string {
    const key = this.keys.get(KEY_VERSION);
    if (!key) {
      throw new Error('PAYROLL_ENCRYPTION_KEY belum dikonfigurasi.');
    }
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const ciphertext = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return [
      KEY_VERSION,
      iv.toString('base64url'),
      tag.toString('base64url'),
      ciphertext.toString('base64url'),
    ].join(':');
  }

  decrypt(payload: string): string {
    const parts = payload.split(':');
    if (parts.length !== 4) {
      throw new Error('Format data terenkripsi tidak valid.');
    }
    const [version, ivRaw, tagRaw, cipherRaw] = parts;
    const key = this.keys.get(version);
    if (!key) {
      throw new Error(`Kunci enkripsi versi ${version} tidak tersedia.`);
    }
    const decipher = createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(ivRaw, 'base64url'),
    );
    decipher.setAuthTag(Buffer.from(tagRaw, 'base64url'));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(cipherRaw, 'base64url')),
      decipher.final(),
    ]);
    return plaintext.toString('utf8');
  }

  mask(value: string, visibleTail = 4): string {
    const trimmed = value.trim();
    if (trimmed.length <= visibleTail) return '*'.repeat(trimmed.length);
    return (
      '*'.repeat(trimmed.length - visibleTail) + trimmed.slice(-visibleTail)
    );
  }
}
