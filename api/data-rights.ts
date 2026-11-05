import { handleDataRightsRequest } from '../server/dataRights.js';

export default {
  async fetch(request: Request) {
    return handleDataRightsRequest(request, process.env);
  },
};
