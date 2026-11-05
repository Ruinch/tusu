export const STORAGE_PREFERENCES_KEY = 'tysu_storage_preferences_v1';
export const STORAGE_PREFERENCES_EVENT = 'tysu-storage-preferences-changed';
export const STORAGE_PREFERENCES_VERSION = '1.0';

export type StoragePreferences = {
  version: typeof STORAGE_PREFERENCES_VERSION;
  savedAt: string;
  necessary: true;
  optional: false;
};

/** No optional storage or tracking is enabled, including before a choice. */
export function parseStoragePreferences(raw: string | null, now = Date.now()): StoragePreferences | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<StoragePreferences> | null;
    const savedAt = typeof value?.savedAt === 'string' ? Date.parse(value.savedAt) : Number.NaN;
    if (value?.version !== STORAGE_PREFERENCES_VERSION || value.necessary !== true || value.optional !== false
      || !Number.isFinite(savedAt) || savedAt > now + 86_400_000) return null;
    return { version: STORAGE_PREFERENCES_VERSION, savedAt: value.savedAt as string, necessary: true, optional: false };
  } catch {
    return null;
  }
}
