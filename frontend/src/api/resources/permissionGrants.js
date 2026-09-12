import api from '../client';
import { body } from './httpHelpers';

const ENDPOINT = '/api/permission-management/permissions';

/** ABP's provider names: a grant belongs either to a role or to a single user. */
export const GRANT_PROVIDER = {
  role: 'R',
  user: 'U',
};

/**
 * Reading and writing permission grants.
 *
 * Note the asymmetry: a *read* reports the effective state (a permission granted by one of the
 * user's roles comes back `isGranted: true` with that role listed in `grantedProviders`), while a
 * *write* only ever touches grants owned by the provider you name. Writing `false` for a
 * role-granted permission on the user provider therefore changes nothing the user can see.
 */
export const permissionGrantsApi = {
  ofRole: (roleName) =>
    api
      .get(ENDPOINT, { params: { providerName: GRANT_PROVIDER.role, providerKey: roleName } })
      .then(body),

  ofUser: (userId) =>
    api
      .get(ENDPOINT, { params: { providerName: GRANT_PROVIDER.user, providerKey: userId } })
      .then(body),

  setForRole: (roleName, permissions) =>
    api
      .put(
        ENDPOINT,
        { permissions },
        { params: { providerName: GRANT_PROVIDER.role, providerKey: roleName } },
      )
      .then(body),

  setForUser: (userId, permissions) =>
    api
      .put(
        ENDPOINT,
        { permissions },
        { params: { providerName: GRANT_PROVIDER.user, providerKey: userId } },
      )
      .then(body),
};

/** True when `permission` is granted through the given provider, e.g. inherited from a role. */
export const isGrantedBy = (permission, provider) =>
  (permission.grantedProviders ?? []).some((source) => source.providerName === provider);

/** The role a permission was inherited from, or undefined when it is a direct grant. */
export const grantingRoleOf = (permission) =>
  (permission.grantedProviders ?? []).find(
    (source) => source.providerName === GRANT_PROVIDER.role,
  )?.providerKey;
