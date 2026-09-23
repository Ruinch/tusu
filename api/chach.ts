import { handleChachRequest } from '../server/chach.ts';

export default {
  fetch(request: Request) {
    return handleChachRequest(request, process.env);
  },
};
