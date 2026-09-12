import api from '../client';
import { body, items } from './httpHelpers';

const PLANS = '/api/app/plan';

/**
 * The SaaS plan catalogue, the subscription of each tenant, and what the signed-in tenant has
 * used of its own plan.
 *
 * The catalogue is a `ListResultDto` rather than a paged one — a deployment has a handful of
 * plans — so `list` and `subscriptions` hand back plain arrays.
 */
export const plansApi = {
  list: () => api.get(PLANS).then(items),

  get: (id) => api.get(`${PLANS}/${id}`).then(body),

  create: (payload) => api.post(PLANS, payload).then(body),
  update: (id, payload) => api.put(`${PLANS}/${id}`, payload).then(body),
  remove: (id) => api.delete(`${PLANS}/${id}`).then(body),

  /** Which plan every tenant is on, with the expiry that goes with it. */
  subscriptions: () => api.get(`${PLANS}/subscriptions`).then(items),

  assign: (payload) => api.post(`${PLANS}/assign`, payload).then(body),

  /** The caller's own plan with a used/limit pair per quota; the host has no plan and gets none. */
  myUsage: () => api.get(`${PLANS}/my-usage`).then(body),
};
