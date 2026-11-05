import assert from 'node:assert/strict';
import test from 'node:test';
import { isPublicLanding, type PublicLandingState } from '../src/utils/publicLanding.ts';

const introduction: PublicLandingState = {
  workspacePage: 'route', currentStage: 1,
  isCampusExplorerOpen: false, isDiscoveryLabOpen: false, hasCompletedRoute: false,
};

test('an incomplete first-stage introduction is public without an authentication prerequisite', () => {
  assert.equal(isPublicLanding(introduction), true);
});

test('direct account and essay destinations never become a public landing', () => {
  assert.equal(isPublicLanding({ ...introduction, workspacePage: 'account' }), false);
  assert.equal(isPublicLanding({ ...introduction, workspacePage: 'essay' }), false);
});

test('profile, diagnostics, choice, comparison, roadmap and focus remain private', () => {
  for (const currentStage of [2, 3, 4, 5, 6, 7]) {
    assert.equal(isPublicLanding({ ...introduction, currentStage }), false, `stage ${currentStage}`);
  }
});

test('a completed route dashboard remains private even at stage one', () => {
  assert.equal(isPublicLanding({ ...introduction, hasCompletedRoute: true }), false);
});

test('Atlas and Compass research remain private independently of the underlying route stage', () => {
  for (const workspacePage of ['route', 'account', 'essay'] as const) {
    for (const currentStage of [1, 2, 3, 4, 5, 6, 7]) {
      assert.equal(isPublicLanding({ ...introduction, workspacePage, currentStage, isCampusExplorerOpen: true }), false);
      assert.equal(isPublicLanding({ ...introduction, workspacePage, currentStage, isDiscoveryLabOpen: true }), false);
    }
  }
});

test('unknown or incomplete navigation state fails closed', () => {
  for (const currentStage of [0, -1, 8, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(isPublicLanding({ ...introduction, currentStage }), false);
  }
  assert.equal(isPublicLanding({ ...introduction, workspacePage: 'unknown' } as unknown as PublicLandingState), false);
  for (const field of ['isCampusExplorerOpen', 'isDiscoveryLabOpen', 'hasCompletedRoute']) {
    assert.equal(isPublicLanding({ ...introduction, [field]: undefined } as unknown as PublicLandingState), false);
  }
});
