export type RouteOwnerTransition = 'anonymous' | 'claim' | 'same' | 'switch' | 'logout';

/**
 * Describes whether the locally open admissions route still belongs to the
 * active account. A first sign-in claims the route that is already open in
 * this browser; only a real account switch or logout must discard it.
 */
export function classifyRouteOwnerTransition(
  storedOwnerId: string | null,
  activeUserId: string | null,
): RouteOwnerTransition {
  if (!activeUserId) return storedOwnerId ? 'logout' : 'anonymous';
  if (!storedOwnerId) return 'claim';
  return storedOwnerId === activeUserId ? 'same' : 'switch';
}

export function shouldClearAccountScopedRoute(transition: RouteOwnerTransition) {
  return transition === 'switch' || transition === 'logout';
}
