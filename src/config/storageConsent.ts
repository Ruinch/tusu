import {
  parseStoragePreferences,
  STORAGE_PREFERENCES_EVENT,
  STORAGE_PREFERENCES_KEY,
  STORAGE_PREFERENCES_VERSION,
  type StoragePreferences,
} from './storageConsentConstants.js';

export * from './storageConsentConstants.js';

export function readStoragePreferences(): StoragePreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseStoragePreferences(window.localStorage.getItem(STORAGE_PREFERENCES_KEY));
  } catch {
    return null;
  }
}

export function storeNecessaryStoragePreferences(): StoragePreferences {
  const preferences: StoragePreferences = {
    version: STORAGE_PREFERENCES_VERSION,
    savedAt: new Date().toISOString(),
    necessary: true,
    optional: false,
  };
  try {
    window.localStorage.setItem(STORAGE_PREFERENCES_KEY, JSON.stringify(preferences));
  } catch {
    // The notice can be dismissed for this page even if browser storage is blocked.
  }
  window.dispatchEvent(new Event(STORAGE_PREFERENCES_EVENT));
  return preferences;
}
