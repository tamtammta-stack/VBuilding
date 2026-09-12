import api from '../client';
import { body, items } from './httpHelpers';

/**
 * ABP's Identity module. Note that `update` is the only way to change a user: ABP has no partial
 * update, so callers must resend the fields they are not changing, which is what `patchUser` does.
 */
export const usersApi = {
  list: (params) => api.get('/api/identity/users', { params }).then(body),

  create: (payload) =>
    api
      .post('/api/identity/users', { isActive: true, lockoutEnabled: true, ...payload })
      .then(body),

  /**
   * Applies `changes` on top of the user's current values.
   * `concurrencyStamp` must come from a freshly loaded row, so reload the list after any update.
   */
  patch: (user, changes) =>
    api
      .put(`/api/identity/users/${user.id}`, {
        userName: user.userName,
        name: user.name,
        surname: user.surname,
        email: user.email,
        phoneNumber: user.phoneNumber,
        isActive: user.isActive,
        lockoutEnabled: user.lockoutEnabled,
        concurrencyStamp: user.concurrencyStamp,
        ...changes,
      })
      .then(body),

  remove: (id) => api.delete(`/api/identity/users/${id}`).then(body),

  rolesOf: (id) => api.get(`/api/identity/users/${id}/roles`).then(items),

  setRoles: (id, roleNames) => api.put(`/api/identity/users/${id}/roles`, { roleNames }).then(body),
};

export const rolesApi = {
  all: () => api.get('/api/identity/roles/all').then(items),
};

export const tenantsApi = {
  list: (params) => api.get('/api/multi-tenancy/tenants', { params }).then(items),
  create: (payload) => api.post('/api/multi-tenancy/tenants', payload).then(body),
};

export const accountApi = {
  changePassword: (payload) =>
    api.post('/api/account/my-profile/change-password', payload).then(body),
};
