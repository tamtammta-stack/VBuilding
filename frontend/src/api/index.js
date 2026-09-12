/**
 * Single entry point for everything that talks to the backend.
 *
 * Screens import from here and never from `./client` directly, so the axios instance, the auth
 * header and the refresh-token dance stay an implementation detail of this folder.
 */
export { errorMessage, paging, loadAuth, saveAuth, clearAuth } from './client';
export { queryParams } from './resources/httpHelpers';

export { authApi, userPreferencesApi } from './resources/account';
export { accountApi, rolesApi, tenantsApi, usersApi } from './resources/identity';
export {
  GRANT_PROVIDER,
  grantingRoleOf,
  isGrantedBy,
  permissionGrantsApi,
} from './resources/permissionGrants';
export { INVITATION_STATUS_KEY, invitationsApi } from './resources/invitations';
export { apartmentsApi, buildingsApi, floorsApi } from './resources/buildings';
export { residentsApi, vehiclesApi } from './resources/people';
export { feeTypesApi, invoicesApi } from './resources/billing';
export {
  ATTACHMENT_KIND,
  CASE_PRIORITY,
  CASE_STATUS,
  CASE_TYPE,
  caseAttachmentsApi,
  casesApi,
  issueGroupsApi,
} from './resources/cases';
export { plansApi } from './resources/plans';
export { reportsApi } from './resources/reports';
export { IMPORT_KIND, importsApi } from './resources/imports';
