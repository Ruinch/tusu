import { handlePrivacyConsentRequest } from '../server/privacyConsent.js';

export default {
  fetch(request: Request) {
    return handlePrivacyConsentRequest(request, process.env);
  },
};
