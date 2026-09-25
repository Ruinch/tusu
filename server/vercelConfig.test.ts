import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

type VercelConfig = {
  framework?: string;
  functions?: Record<string, { maxDuration?: number; includeFiles?: string }>;
  rewrites?: Array<{ source?: string; destination?: string }>;
};

const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as VercelConfig;

test('Vercel keeps Chach as its own function and sends Atlas API paths to FastAPI', () => {
  assert.equal(config.framework, 'vite');
  assert.ok(existsSync('api/chach.ts'));
  assert.ok(existsSync('api/index.py'));
  assert.ok(config.functions?.['api/chach.ts']);
  assert.ok(config.functions?.['api/index.py']);

  const rewrites = config.rewrites ?? [];
  assert.deepEqual(
    rewrites.map(({ source }) => source),
    [
      '/api/health',
      '/api/integrations',
      '/api/institutions',
      '/api/search/suggest',
      '/api/atlas/:path*',
      '/api/profiles/:path*',
      '/api/assets/:path*',
      '/api/compare',
    ],
  );
  assert.ok(rewrites.every(({ destination }) => destination === '/api'));
  assert.ok(rewrites.every(({ source }) => source !== '/api/chach'));
  assert.ok(rewrites.every(({ source }) => source !== '/api/:path*'));
});
