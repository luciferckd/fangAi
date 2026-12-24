import { env } from 'node:process';
import { handleBilling } from '../server/billing.js';

export default {
  fetch(request) {
    return handleBilling(request, env);
  },
};
