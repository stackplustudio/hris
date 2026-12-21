import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmailService {
  private readonly apiKey: string;
  private readonly fromAddress: string;
  private readonly frontendUrl: string;

  constructor(config: ConfigService) {
    this.apiKey = (config.get<string>('RESEND_API_KEY') ?? '').trim();
    this.fromAddress = (config.get<string>('EMAIL_FROM') ?? '').trim();
    this.frontendUrl = (
      config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000'
    ).trim();
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.fromAddress);
  }

  async sendActivationEmail(input: {
    to: string;
    companyName: string;
    activationToken: string;
  }): Promise<{ sent: boolean; messageId?: string }> {
    if (!this.isConfigured()) {
      return { sent: false };
    }
    const activationUrl = `${this.frontendUrl}/activate?token=${encodeURIComponent(input.activationToken)}`;
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: this.fromAddress,
          to: [input.to],
          subject: `Aktivasi akun perusahaan ${input.companyName} - StackPlus HRIS`,
          text: [
            `Akun perusahaan ${input.companyName} telah dibuat dengan masa uji coba 14 hari.`,
            `Aktifkan email Anda melalui tautan berikut: ${activationUrl}`,
          ].join('\n\n'),
        }),
      });
      if (!response.ok) return { sent: false };
      const body = (await response.json()) as { id?: string };
      return { sent: true, messageId: body.id };
    } catch {
      // Email delivery must not roll back tenant registration when the provider is unreachable.
      return { sent: false };
    }
  }
}
