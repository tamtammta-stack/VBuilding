import api from '../client';
import { body } from './httpHelpers';

/** The project's own JWT endpoints; ABP's OpenIddict module is deliberately not used. */
export const authApi = {
  login: ({ userName, password, tenantName }) =>
    api
      .post('/api/auth/login', { userName, password, tenantName: tenantName || null })
      .then(body),

  /** Profile plus the granted permission names the client builds its menu from. */
  me: () => api.get('/api/auth/me').then(body),
};

/** UI preferences stored per user on the server, so a person keeps their theme on any machine. */
export const userPreferencesApi = {
  get: () => api.get('/api/app/user-preference').then(body),
  save: (preferences) => api.put('/api/app/user-preference', preferences).then(body),
  reset: () => api.post('/api/app/user-preference/reset').then(body),
};
