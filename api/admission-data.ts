import { handleAdmissionRegistryRequest } from '../server/admissionRegistryWorkflow.js';

export default {
  async fetch(request: Request) {
    return handleAdmissionRegistryRequest(request, process.env);
  },
};

