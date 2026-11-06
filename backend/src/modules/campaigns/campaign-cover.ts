import { StorageProvider } from '../media/storage-provider';

export function campaignCoverKey(tenantId: string, campaignId: string, url: string | null): string | null {
  const prefix = `tenants/${tenantId}/campaigns/${campaignId}/`;
  const index = url?.indexOf(prefix) ?? -1;
  return url && index >= 0 ? decodeURIComponent(url.slice(index).split('?')[0]) : null;
}

export async function campaignCoverUrl(storage: StorageProvider, tenantId: string, campaignId: string, url: string | null): Promise<string | null> {
  const key = campaignCoverKey(tenantId, campaignId, url);
  return key ? storage.getUrl(key) : url;
}
