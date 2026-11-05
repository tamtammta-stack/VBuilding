import api from '../client';
import { body, items } from './httpHelpers';

export const residentsApi = {
  list: (params) => api.get('/api/app/resident', { params }).then(body),
  ofApartment: (apartmentId) =>
    api
      .get('/api/app/resident', { params: { ApartmentId: apartmentId, MaxResultCount: 100 } })
      .then(items),

  create: (payload) => api.post('/api/app/resident', payload).then(body),
  update: (id, payload) => api.put(`/api/app/resident/${id}`, payload).then(body),
  remove: (id) => api.delete(`/api/app/resident/${id}`).then(body),

  /** Creates a portal account for the resident and assigns them the `resident` role. */
  createAccount: (id, { userName, password }) =>
    api.post(`/api/app/resident/${id}/account`, { userName, password }).then(body),
};

export const vehiclesApi = {
  list: (params) => api.get('/api/app/vehicle', { params }).then(body),
  create: (payload) => api.post('/api/app/vehicle', payload).then(body),
  update: (id, payload) => api.put(`/api/app/vehicle/${id}`, payload).then(body),
  remove: (id) => api.delete(`/api/app/vehicle/${id}`).then(body),
};
