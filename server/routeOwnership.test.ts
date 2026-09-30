import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyRouteOwnerTransition,
  shouldClearAccountScopedRoute,
} from '../src/utils/routeOwnership.ts';

test('privacy refresh for the same account preserves the open route and comparison', () => {
  const transition = classifyRouteOwnerTransition('user-1', 'user-1');
  assert.equal(transition, 'same');
  assert.equal(shouldClearAccountScopedRoute(transition), false);
});

test('first sign-in claims the route already open in this browser', () => {
  const transition = classifyRouteOwnerTransition(null, 'user-1');
  assert.equal(transition, 'claim');
  assert.equal(shouldClearAccountScopedRoute(transition), false);
});

test('a real account switch clears account-scoped route state', () => {
  const transition = classifyRouteOwnerTransition('user-1', 'user-2');
  assert.equal(transition, 'switch');
  assert.equal(shouldClearAccountScopedRoute(transition), true);
});

test('logout clears route state owned by the previous account', () => {
  const transition = classifyRouteOwnerTransition('user-1', null);
  assert.equal(transition, 'logout');
  assert.equal(shouldClearAccountScopedRoute(transition), true);
});
