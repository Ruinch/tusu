import assert from 'node:assert/strict';
import test from 'node:test';
import { workspaceNavigation, workspacePageFromHash } from '../src/utils/workspaceNavigation.ts';

test('workspace URLs support direct account and essay entry', () => {
  assert.equal(workspacePageFromHash('#account'), 'account');
  assert.equal(workspacePageFromHash('#essay'), 'essay');
  assert.equal(workspacePageFromHash(''), 'route');
  assert.equal(workspacePageFromHash('#route'), 'route');
});

test('skip links and unrelated fragments do not switch workspace pages', () => {
  assert.equal(workspacePageFromHash('#main-content'), null);
  assert.equal(workspacePageFromHash('#other-section'), null);
});

test('workspace navigation retains project path, query and unrelated history state', () => {
  const state = { source: 'comparison', scroll: 250 };
  assert.deepEqual(workspaceNavigation('https://tysu.example/planner?lang=ru#account', state, 'essay'), {
    url: '/planner?lang=ru#essay', state, replace: false,
  });
  assert.deepEqual(state, { source: 'comparison', scroll: 250 });
});

test('opening essay from a programme dialog replaces its guard without carrying it to the page', () => {
  const modalState = { source: 'comparison', __tysuModalLayer: 'active-dialog' };
  assert.deepEqual(workspaceNavigation('https://tysu.example/?lang=ru', modalState, 'essay'), {
    url: '/?lang=ru#essay', state: { source: 'comparison' }, replace: true,
  });
  assert.equal(modalState.__tysuModalLayer, 'active-dialog');
});

test('returning to route clears the page hash without changing query or stored data', () => {
  assert.deepEqual(workspaceNavigation('https://tysu.example/planner?lang=kk#essay', null, 'route'), {
    url: '/planner?lang=kk', state: {}, replace: false,
  });
});
