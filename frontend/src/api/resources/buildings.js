import api from '../client';
import { body, items } from './httpHelpers';

export const buildingsApi = {
  list: (params) => api.get('/api/app/building', { params }).then(body),
  options: (params) => api.get('/api/app/building', { params }).then(items),
  update: (id, payload) => api.put(`/api/app/building/${id}`, payload).then(body),
};

export const floorsApi = {
  ofBuilding: (buildingId) => api.get('/api/app/floor', { params: { buildingId } }).then(items),

  /** Creates a range of floors and their apartments in one call; existing ones are skipped. */
  generate: (payload) => api.post('/api/app/floor/generate', payload).then(body),
};

export const apartmentsApi = {
  list: (params) => api.get('/api/app/apartment', { params }).then(body),
  get: (id) => api.get(`/api/app/apartment/${id}`).then(body),
  create: (payload) => api.post('/api/app/apartment', payload).then(body),
  update: (id, payload) => api.put(`/api/app/apartment/${id}`, payload).then(body),
  remove: (id) => api.delete(`/api/app/apartment/${id}`).then(body),

  /**
   * Lightweight list for dropdowns. `buildingId` is a path segment rather than a query parameter
   * because ABP promotes a lone id-suffixed argument to the route.
   */
  lookup: (buildingId) => api.get(`/api/app/apartment/lookup/${buildingId}`).then(items),
};
