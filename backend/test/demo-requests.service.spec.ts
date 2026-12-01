import { ServiceUnavailableException } from '@nestjs/common';
import { PublicContactMailerService } from '../src/modules/public-contacts/public-contact-mailer.service';
import { DemoRequestsService } from '../src/modules/public-contacts/demo-requests.service';

describe('DemoRequestsService', () => {
  const request = {
    companyName: '  Revenda Exemplo  ',
    cnpj: '12345678000199',
    phone: ' (11) 99999-1234 ',
    email: '  VENDAS@EXEMPLO.COM.BR ',
  };

  let sendDemoRequest: jest.Mock;
  let service: DemoRequestsService;

  beforeEach(() => {
    sendDemoRequest = jest.fn().mockResolvedValue('sent');
    const mailer = { sendDemoRequest } as unknown as PublicContactMailerService;
    service = new DemoRequestsService(mailer);
  });

  it('sends normalized company contact details to the mailer', async () => {
    await expect(service.create(request, '203.0.113.25')).resolves.toEqual({ accepted: true });

    expect(sendDemoRequest).toHaveBeenCalledWith({
      companyName: 'Revenda Exemplo',
      cnpj: request.cnpj,
      phone: '(11) 99999-1234',
      email: 'vendas@exemplo.com.br',
    });
  });

  it('does not send requests that fill the honeypot field', async () => {
    await expect(
      service.create({ ...request, website: 'https://spam.example' }, '203.0.113.25')
    ).resolves.toEqual({ accepted: true });

    expect(sendDemoRequest).not.toHaveBeenCalled();
  });

  it.each(['not_configured', 'failed'])(
    'reports an unavailable mailer when the result is %s',
    async result => {
      sendDemoRequest.mockResolvedValue(result);

      await expect(service.create(request, '203.0.113.25')).rejects.toBeInstanceOf(
        ServiceUnavailableException
      );
    }
  );

  it('rate limits repeated submissions from the same IP', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await service.create(request, '203.0.113.25');
    }

    await expect(service.create(request, '203.0.113.25')).rejects.toMatchObject({ status: 429 });
    expect(sendDemoRequest).toHaveBeenCalledTimes(5);
  });
});
