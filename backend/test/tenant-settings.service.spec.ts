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

  it('deletes tenant data and images while preserving users with another merchant membership', async () => {
    const sharedUser = { id: 'shared-user' };
    const tenantOnlyUser = { id: 'tenant-only-user' };
    const tx = {
      user: {
        findMany: jest.fn().mockResolvedValue([sharedUser, tenantOnlyUser]),
        update: jest.fn().mockResolvedValue(undefined),
        delete: jest.fn().mockResolvedValue(undefined),
      },
      tenantMembership: {
        findMany: jest
          .fn()
          .mockResolvedValueOnce([{ tenantId: 'tenant-b', role: 'OWNER' }])
          .mockResolvedValueOnce([]),
      },
      qrCode: { deleteMany: jest.fn().mockResolvedValue(undefined) },
      vehicleSale: { deleteMany: jest.fn().mockResolvedValue(undefined) },
      vehicleMedia: { deleteMany: jest.fn().mockResolvedValue(undefined) },
      vehicleAiSuggestion: { deleteMany: jest.fn().mockResolvedValue(undefined) },
      campaign: { deleteMany: jest.fn().mockResolvedValue(undefined) },
      vehicle: { deleteMany: jest.fn().mockResolvedValue(undefined) },
      tenant: { delete: jest.fn().mockResolvedValue(undefined) },
    };
    const prisma = {
      tenant: {
        findUnique: jest.fn().mockResolvedValue({
          ...tenantA,
          settings: {
            logoUrl: 'https://cdn/tenants/tenant-a/branding/logo.png',
            faviconUrl: null,
          },
        }),
      },
      vehicleMedia: {
        findMany: jest.fn().mockResolvedValue([
          { storageKey: 'tenants/tenant-a/vehicles/vehicle-1/photo.webp' },
          { storageKey: 'legacy-vehicle-photo.webp' },
        ]),
      },
      $transaction: jest.fn((callback: (transaction: typeof tx) => Promise<void>) =>
        callback(tx)
      ),
    };
    const storage = { delete: jest.fn().mockResolvedValue(undefined) };
    const service = new TenantSettingsService(prisma as never, storage as never);

    await service.deleteTenant('tenant-a');

    expect(storage.delete).toHaveBeenCalledTimes(2);
    expect(storage.delete).toHaveBeenCalledWith(
      'tenants/tenant-a/vehicles/vehicle-1/photo.webp'
    );
    expect(storage.delete).toHaveBeenCalledWith('tenants/tenant-a/branding/logo.png');
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: 'shared-user' },
      data: { tenantId: 'tenant-b', role: 'OWNER' },
    });
    expect(tx.user.delete).toHaveBeenCalledWith({ where: { id: 'tenant-only-user' } });
    expect(tx.qrCode.deleteMany).toHaveBeenCalledWith({ where: { tenantId: 'tenant-a' } });
    expect(tx.vehicleSale.deleteMany).toHaveBeenCalledWith({ where: { tenantId: 'tenant-a' } });
    expect(tx.vehicleMedia.deleteMany).toHaveBeenCalledWith({ where: { tenantId: 'tenant-a' } });
    expect(tx.vehicleAiSuggestion.deleteMany).toHaveBeenCalledWith({ where: { tenantId: 'tenant-a' } });
    expect(tx.campaign.deleteMany).toHaveBeenCalledWith({ where: { tenantId: 'tenant-a' } });
    expect(tx.vehicle.deleteMany).toHaveBeenCalledWith({ where: { tenantId: 'tenant-a' } });
    expect(tx.tenant.delete).toHaveBeenCalledWith({ where: { id: 'tenant-a' } });
  });

  it('does not delete tenant data if image storage deletion fails', async () => {
    const prisma = {
      tenant: {
        findUnique: jest.fn().mockResolvedValue({ ...tenantA, settings: null }),
      },
      vehicleMedia: {
        findMany: jest.fn().mockResolvedValue([
          { storageKey: 'tenants/tenant-a/vehicles/vehicle-1/photo.webp' },
        ]),
      },
      $transaction: jest.fn(),
    };
    const storage = { delete: jest.fn().mockRejectedValue(new Error('Storage unavailable')) };
    const service = new TenantSettingsService(prisma as never, storage as never);

    await expect(service.deleteTenant('tenant-a')).rejects.toThrow('Storage unavailable');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
