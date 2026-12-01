import { HttpException, HttpStatus, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { CreateDemoRequestDto } from './dto/create-demo-request.dto';
import { ContactEmailResult, PublicContactMailerService } from './public-contact-mailer.service';

@Injectable()
export class DemoRequestsService {
  private readonly rateLimitWindowMs = 10 * 60 * 1000;
  private readonly rateLimitMaxAttempts = 5;
  private readonly attemptsByIp = new Map<string, { attempts: number; expiresAt: number }>();

  constructor(private readonly mailer: PublicContactMailerService) {}

  async create(dto: CreateDemoRequestDto, clientIp = 'unknown') {
    if (dto.website?.trim()) return { accepted: true };
    this.consumeRateLimit(clientIp || 'unknown');

    const emailStatus: ContactEmailResult = await this.mailer.sendDemoRequest({
      companyName: dto.companyName.trim(),
      cnpj: dto.cnpj,
      phone: dto.phone.trim(),
      email: dto.email.trim().toLowerCase(),
    });
    if (emailStatus !== 'sent') {
      throw new ServiceUnavailableException(
        'Não foi possível enviar sua solicitação agora. Tente novamente mais tarde.'
      );
    }

    return { accepted: true };
  }

  private consumeRateLimit(clientIp: string) {
    const now = Date.now();
    const current = this.attemptsByIp.get(clientIp);
    if (!current || current.expiresAt <= now) {
      this.attemptsByIp.set(clientIp, { attempts: 1, expiresAt: now + this.rateLimitWindowMs });
      return;
    }

    if (current.attempts >= this.rateLimitMaxAttempts) {
      throw new HttpException(
        'Muitas solicitações. Tente novamente mais tarde.',
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    current.attempts += 1;
    if (this.attemptsByIp.size > 5000) {
      for (const [ip, attempt] of this.attemptsByIp) {
        if (attempt.expiresAt <= now) this.attemptsByIp.delete(ip);
      }
    }
  }
}
