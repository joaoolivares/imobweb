import { TenantSettingsService } from '../src/modules/tenant-settings/tenant-settings.service';

describe('TenantSettingsService', () => {
  const tenantA = { id: 'tenant-a', name: 'Tenant A', slug: 'loja-a' };
  const tenantB = { id: 'tenant-b', name: 'Tenant B', slug: 'loja-b' };
  const settingsA = {
    id: 'settings-a',
    tenantId: 'tenant-a',
    displayName: 'Loja A',
    logoUrl: 'https://cdn/logo-a.svg',
    customDomain: 'loja-a.com.br',
    primaryColor: '#112233',
    secondaryColor: null,
    accentColor: null,
    faviconUrl: null,
    socialLinks: { instagram: '@lojaa' },
    phone: null,
    whatsapp: null,
    contactEmail: 'contato@loja-a.com.br',
    address: null,
    description: null,
    storefrontContent: {
      heroTitle: 'Seu próximo carro',
      aboutDescription: 'Uma história breve sobre a loja.',
      internalSecret: 'não publicar',
    },
    theme: { mode: 'light' },
    seo: { title: 'Loja A' },
  };

  it('updates and returns only settings from the authenticated tenant', async () => {
    const prisma = {
      tenant: {
        findUnique: jest.fn().mockResolvedValue(tenantA),
      },
      tenantSettings: {
        upsert: jest.fn().mockResolvedValue(settingsA),
      },
    };
    const service = new TenantSettingsService(prisma as never, {} as never);

    const result = await service.updateForTenant('tenant-a', {
      displayName: 'Loja A',
      primaryColor: '#112233',
    });

    expect(result.tenantSlug).toBe('loja-a');
    expect(result.displayName).toBe('Loja A');
    expect(result.contactEmail).toBe('contato@loja-a.com.br');
    expect(prisma.tenantSettings.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tenantId: 'tenant-a' } })
    );
  });

  it('resolves branding by slug or custom domain and never crosses tenants', async () => {
    const prisma = {
      tenant: {
        findFirst: jest
          .fn()
          .mockResolvedValue({ ...tenantB, settings: { ...settingsA, tenantId: 'tenant-b' } }),
      },
    };
    const service = new TenantSettingsService(prisma as never, {} as never);

    const result = await service.getPublicByIdentifier('loja-b.com.br');

    expect(result.tenantSlug).toBe('loja-b');
    expect(result.contactEmail).toBeNull();
    expect(result.storefrontContent).toMatchObject({
      heroTitle: 'Seu próximo carro',
      aboutDescription: 'Uma história breve sobre a loja.',
    });
    expect(result.storefrontContent).not.toHaveProperty('internalSecret');
    expect(prisma.tenant.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { OR: [{ slug: 'loja-b.com.br' }, { settings: { customDomain: 'loja-b.com.br' } }] },
      })
    );
    expect(result.tenantSlug).not.toBe(tenantA.slug);
  });

  it('returns a versioned public layout for a merchant identifier', async () => {
    const prisma = {
      tenant: {
        findFirst: jest.fn().mockResolvedValue({
          ...tenantB,
          settings: { ...settingsA, tenantId: tenantB.id, theme: { themeName: 'onyx' } },
        }),
      },
    };
    const service = new TenantSettingsService(prisma as never, {} as never);

    const result = await service.getLayoutMerchant('LOJA-B.COM.BR');

    expect(result).toMatchObject({
      version: 1,
      idSeller: tenantB.id,
      slug: tenantB.slug,
      displayName: 'Loja A',
      branding: {
        logoUrl: 'https://cdn/logo-a.svg',
        colors: { primary: '#112233' },
        themeName: 'onyx',
      },
      content: {
        storefrontContent: {
          heroTitle: 'Seu próximo carro',
          aboutDescription: 'Uma história breve sobre a loja.',
        },
      },
      seo: { title: 'Loja A' },
    });
    expect(result.content.storefrontContent).not.toHaveProperty('internalSecret');
    expect(result.branding.tokens).toEqual({
      version: 1,
      themeName: 'onyx',
      fontFamily: null,
      radius: null,
      logoUrl: 'https://cdn/logo-a.svg',
      faviconUrl: settingsA.faviconUrl ?? null,
    });
    expect(prisma.tenant.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { OR: [{ slug: 'loja-b.com.br' }, { settings: { customDomain: 'loja-b.com.br' } }] },
      })
    );
  });

  it('returns a validated storefront template and defaults unknown values to showroom', async () => {
    const prisma = {
      tenant: {
        findFirst: jest
          .fn()
          .mockResolvedValueOnce({
            ...tenantA,
            settings: { ...settingsA, theme: { storefrontTemplate: 'boutique' } },
          })
          .mockResolvedValueOnce({
            ...tenantB,
            settings: { ...settingsA, theme: { storefrontTemplate: 'custom-template' } },
          }),
      },
    };
    const service = new TenantSettingsService(prisma as never, {} as never);

    await expect(service.getLayoutMerchant('loja-a')).resolves.toMatchObject({
      storefrontTemplate: 'boutique',
    });
    await expect(service.getLayoutMerchant('loja-b')).resolves.toMatchObject({
      storefrontTemplate: 'showroom',
    });
  });
});
