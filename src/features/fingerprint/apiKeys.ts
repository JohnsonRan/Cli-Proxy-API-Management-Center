import { apiKeysApi } from '@/services/api/apiKeys';
import { guardConfigConnection } from '@/services/api/configValue';

/** The fingerprint form needs every selectable key, not only the model probe's first key. */
export async function loadFingerprintApiKeys(configured: string[] | undefined): Promise<string[]> {
  const assertConnection = guardConfigConnection();
  const keys = configured ?? (await apiKeysApi.list().catch(() => []));
  assertConnection();
  return [...new Set(keys.map((key) => key.trim()).filter(Boolean))];
}
