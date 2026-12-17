import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { Transporter } from 'nodemailer';

export interface PublicContactEmail {
  to: string;
  replyTo: string;
  storeName: string;
  senderName: string;
  senderPhone?: string;
  message: string;
  vehicle?: { brand: string; model: string; year: number; price: number };
  property?: {
    title: string;
    propertyType: string;
    transactionType: string;
    price: number;
  };
}

export interface DemoRequestEmail {
  companyName: string;
  cnpj: string;
  phone: string;
  email: string;
}

export type ContactEmailResult = 'sent' | 'not_configured' | 'failed';

const DEMO_REQUEST_RECIPIENT = 'contato@revendawebcar.com.br';

@Injectable()
export class PublicContactMailerService {
  private readonly logger = new Logger(PublicContactMailerService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string | null;

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    const port = Number(config.get<string>('SMTP_PORT') || 587);
    const user = config.get<string>('SMTP_USER');
    const password = config.get<string>('SMTP_PASS');
    this.from = config.get<string>('SMTP_FROM') || user || null;
    this.transporter =
      host && this.from
        ? nodemailer.createTransport({
            host,
            port: Number.isFinite(port) ? port : 587,
            secure: config.get<string>('SMTP_SECURE') === 'true' || port === 465,
            ...(user && password ? { auth: { user, pass: password } } : {}),
          })
        : null;
  }

  async sendContactNotification(contact: PublicContactEmail): Promise<ContactEmailResult> {
    if (!this.transporter || !this.from) return 'not_configured';

    const safeStoreName = contact.storeName.replace(/[\r\n]+/g, ' ').slice(0, 120);
    const safeSenderName = contact.senderName.replace(/[\r\n]+/g, ' ').slice(0, 120);
    const interestDescription = contact.property
      ? `${contact.property.title.replace(/[\r\n]+/g, ' ').slice(0, 160)} - ${contact.property.transactionType === 'RENT' ? 'Locação' : 'Venda'} - R$ ${(contact.property.price / 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`
      : contact.vehicle
        ? `${contact.vehicle.brand} ${contact.vehicle.model} ${contact.vehicle.year} - R$ ${(contact.vehicle.price / 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`
        : 'Contato geral da vitrine';

    try {
      await this.transporter.sendMail({
        from: this.from,
        to: contact.to,
        replyTo: contact.replyTo,
        subject: `Novo contato da vitrine - ${safeStoreName}`,
        text: [
          `Novo contato recebido pela vitrine de ${safeStoreName}.`,
          '',
          `Nome: ${safeSenderName}`,
          `E-mail: ${contact.replyTo}`,
          `Telefone: ${contact.senderPhone || 'Não informado'}`,
          `Interesse: ${interestDescription}`,
          '',
          'Mensagem:',
          contact.message,
        ].join('\n'),
      });
      return 'sent';
    } catch (error) {
      this.logger.error(
        `Failed to send storefront contact notification: ${error instanceof Error ? error.message : 'Unknown SMTP error'}`
      );
      return 'failed';
    }
  }

  async sendDemoRequest(contact: DemoRequestEmail): Promise<ContactEmailResult> {
    if (!this.transporter || !this.from) return 'not_configured';

    const safeCompanyName = contact.companyName.replace(/[\r\n]+/g, ' ').slice(0, 120);
    try {
      await this.transporter.sendMail({
        from: this.from,
        to: DEMO_REQUEST_RECIPIENT,
        replyTo: contact.email,
        subject: `Solicitação de demonstração - ${safeCompanyName}`,
        text: [
          'Nova solicitação de demonstração recebida pela landing page.',
          '',
          `Empresa: ${safeCompanyName}`,
          `CNPJ: ${contact.cnpj}`,
          `Telefone: ${contact.phone}`,
          `E-mail: ${contact.email}`,
        ].join('\n'),
      });
      return 'sent';
    } catch (error) {
      this.logger.error(
        `Failed to send demo request notification: ${error instanceof Error ? error.message : 'Unknown SMTP error'}`
      );
      return 'failed';
    }
  }
}
