import { randomUUID } from 'node:crypto';
import { handleChachRequest } from '../server/chach.js';

export default {
  async fetch(request: Request) {
    try {
      return await handleChachRequest(request, process.env);
    } catch (error) {
      const requestId = randomUUID();
      const errorName = error instanceof Error && /^[a-z0-9_.-]{1,80}$/i.test(error.name)
        ? error.name
        : 'UnknownError';
      console.error('[chach] unhandled function error', { requestId, errorName });
      return new Response(JSON.stringify({
        code: 'function_error',
        retryable: false,
        stage: 'runtime',
        trace: [{ stage: 'runtime', status: 'failed' }],
        requestId,
      }), {
        status: 500,
        headers: {
          'Cache-Control': 'no-store',
          'Content-Type': 'application/json; charset=utf-8',
          'X-Request-ID': requestId,
        },
      });
    }
  },
};
