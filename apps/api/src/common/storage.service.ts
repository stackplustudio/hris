import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class StorageService {
  private readonly baseUrl: string;
  private readonly secretKey: string;
  private readonly bucket: string;
  private readonly isTest: boolean;

  constructor(config: ConfigService) {
    this.baseUrl = (config.get<string>('SUPABASE_URL') ?? '')
      .trim()
      .replace(/\/+$/, '');
    this.secretKey = (config.get<string>('SUPABASE_SECRET_KEY') ?? '').trim();
    this.bucket =
      (config.get<string>('STORAGE_BUCKET_PRIVATE') ?? '').trim() ||
      'hris-secure-docs';
    this.isTest = config.get<string>('NODE_ENV') === 'test';
  }

  isConfigured(): boolean {
    return !this.isTest && Boolean(this.baseUrl && this.secretKey);
  }

  private assertConfigured() {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException(
        'Konfigurasi storage privat belum tersedia.',
      );
    }
  }

  private sanitizePath(path: string): string {
    const cleaned = path.replace(/^\/+/, '');
    if (!cleaned || cleaned.includes('..')) {
      throw new Error('Path objek storage tidak valid.');
    }
    return cleaned.split('/').map(encodeURIComponent).join('/');
  }

  async uploadPrivate(
    path: string,
    content: Buffer,
    contentType: string,
  ): Promise<{ bucket: string; path: string }> {
    this.assertConfigured();
    const safePath = this.sanitizePath(path);
    const response = await fetch(
      `${this.baseUrl}/storage/v1/object/${encodeURIComponent(this.bucket)}/${safePath}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          apikey: this.secretKey,
          'Content-Type': contentType,
          'x-upsert': 'true',
        },
        body: new Uint8Array(content),
      },
    );
    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Gagal mengunggah dokumen ke storage privat.',
      );
    }
    return { bucket: this.bucket, path: safePath };
  }

  async createSignedUrl(
    path: string,
    expiresInSeconds = 900,
  ): Promise<{ signedUrl: string; expiresInSeconds: number }> {
    this.assertConfigured();
    const safePath = this.sanitizePath(path);
    const response = await fetch(
      `${this.baseUrl}/storage/v1/object/sign/${encodeURIComponent(this.bucket)}/${safePath}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.secretKey}`,
          apikey: this.secretKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expiresIn: expiresInSeconds }),
      },
    );
    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Gagal membuat tautan unduhan sementara.',
      );
    }
    const payload = (await response.json()) as {
      signedURL?: string;
      signedUrl?: string;
    };
    const relative = payload.signedURL ?? payload.signedUrl;
    if (!relative) {
      throw new ServiceUnavailableException(
        'Respons tautan storage tidak valid.',
      );
    }
    const signedUrl = relative.startsWith('http')
      ? relative
      : `${this.baseUrl}/storage/v1${relative.startsWith('/') ? '' : '/'}${relative}`;
    return { signedUrl, expiresInSeconds };
  }
}
