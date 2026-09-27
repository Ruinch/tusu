export interface RouteResetStorage {
  removeItem: (key: string) => void;
  setItem: (key: string, value: string) => void;
}

export const CURRENT_ROUTE_STORAGE_KEYS = [
  'tysu_profile_v1',
  'tysu_stage_v1',
  'tysu_tasks_completed_v1',
] as const;

export const LEGACY_ROUTE_STORAGE_KEYS = [
  'admitroute_profile_v1',
  'admitroute_stage_v1',
  'admitroute_tasks_completed_v1',
] as const;

export const ROUTE_OWNER_STORAGE_KEY = 'tysu_route_owner_v1';

/** Clears admissions planning only. Account, session, portfolio and Compass stay intact. */
export function clearLocalAdmissionRoute(storage: RouteResetStorage, ownerUserId?: string) {
  [...CURRENT_ROUTE_STORAGE_KEYS, ...LEGACY_ROUTE_STORAGE_KEYS]
    .forEach(key => storage.removeItem(key));

  if (ownerUserId) storage.setItem(ROUTE_OWNER_STORAGE_KEY, ownerUserId);
  else storage.removeItem(ROUTE_OWNER_STORAGE_KEY);
}
