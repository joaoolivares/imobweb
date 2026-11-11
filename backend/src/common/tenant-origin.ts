export function parseWebOrigin(value: string): URL | null {
  try {
    const url = new URL(value);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.pathname !== '/' ||
      url.search ||
      url.hash
    ) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

export function normalizeTenantDomain(value: string): string | null {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  const url = parseWebOrigin(trimmed.includes('://') ? trimmed : `https://${trimmed}`);
  return url?.hostname ?? null;
}

export function isAllowedTenantOrigin(
  origin: string | undefined,
  customDomain: string | null | undefined,
  environment: string | undefined,
  trustedOrigins: string[] = []
): boolean {
  if (!origin) return false;
  const url = parseWebOrigin(origin);
  if (!url) return false;

  if (
    trustedOrigins.some(trustedOrigin => {
      const trustedUrl = parseWebOrigin(trustedOrigin.trim());
      return trustedUrl?.origin === url.origin;
    })
  ) {
    return true;
  }

  if (
    environment !== 'production' &&
    ['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname)
  ) {
    return true;
  }

  const domain = customDomain ? normalizeTenantDomain(customDomain) : null;
  if (!domain || url.hostname.toLowerCase() !== domain) return false;
  return environment !== 'production' || (url.protocol === 'https:' && !url.port);
}
