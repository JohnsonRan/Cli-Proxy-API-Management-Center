import { expect, spyOn, test } from 'bun:test';
import { loadFingerprintApiKeys } from '@/features/fingerprint/apiKeys';
import { apiKeysApi } from '@/services/api/apiKeys';
import { apiClient } from '@/services/api/client';

const keys = ['fixture-one', 'fixture-two'];

test('keeps all distinct configured fingerprint keys in order without another request', async () => {
  const list = spyOn(apiKeysApi, 'list').mockResolvedValue([]);
  try {
    expect(await loadFingerprintApiKeys([' fixture-one ', '', ...keys])).toEqual(keys);
    expect(await loadFingerprintApiKeys([])).toEqual([]);
    expect(list).not.toHaveBeenCalled();
  } finally {
    list.mockRestore();
  }
});

test('falls back to the key list before config loads and tolerates lookup failures', async () => {
  const list = spyOn(apiKeysApi, 'list').mockResolvedValueOnce(keys);
  list.mockRejectedValue(new Error('lookup failed'));
  try {
    expect(await loadFingerprintApiKeys(undefined)).toEqual(keys);
    expect(await loadFingerprintApiKeys(undefined)).toEqual([]);
  } finally {
    list.mockRestore();
  }
});

test('rejects keys returned after switching connections', async () => {
  const response = Promise.withResolvers<string[]>();
  const revision = spyOn(apiClient, 'getConnectionRevision').mockReturnValue(1);
  const list = spyOn(apiKeysApi, 'list').mockReturnValue(response.promise);
  try {
    const pending = loadFingerprintApiKeys(undefined);
    revision.mockReturnValue(2);
    response.resolve(keys);
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  } finally {
    list.mockRestore();
    revision.mockRestore();
  }
});
