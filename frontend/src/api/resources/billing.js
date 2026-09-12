import api from '../client';
import { body, items } from './httpHelpers';

export const feeTypesApi = {
  list: (params) => api.get('/api/app/fee-type', { params }).then(items),
  create: (payload) => api.post('/api/app/fee-type', payload).then(body),
  update: (id, payload) => api.put(`/api/app/fee-type/${id}`, payload).then(body),
  remove: (id) => api.delete(`/api/app/fee-type/${id}`).then(body),
};

export const invoicesApi = {
  list: (params) => api.get('/api/app/invoice', { params }).then(body),
  summary: (params) => api.get('/api/app/invoice/summary', { params }).then(body),
  get: (id) => api.get(`/api/app/invoice/${id}`).then(body),

  /** Bills every apartment of a building for one period; already-billed apartments are skipped. */
  generate: (payload) => api.post('/api/app/invoice/generate', payload).then(body),

  recordPayment: (id, payload) =>
    api.post(`/api/app/invoice/${id}/record-payment`, payload).then(body),

  cancel: (id) => api.post(`/api/app/invoice/${id}/cancel`).then(body),
};
